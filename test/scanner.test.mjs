import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractObjectsFromAbap, parseObjectList, scanWorkspace } from '../src/scanner.mjs';
import { buildSummaryMarkdown } from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

describe('ABAP Clean Core scanner', () => {
  it('extracts classic tables, BAPIs, and released CDS views while ignoring comments and Z-objects', () => {
    const abap = `
* Comment mentioning VBAK should be ignored
CLASS zcl_demo IMPLEMENTATION.
  METHOD run.
    DATA lt_z TYPE TABLE OF zcustom_table. " inline comment KNA1 ignored
    SELECT matnr FROM mara INTO TABLE @DATA(lt_m).
    SELECT belnr FROM bseg INTO TABLE @DATA(lt_b).
    CALL FUNCTION 'BAPI_BILLINGDOC_GETDETAIL'.
    SELECT product FROM i_producttp_2 INTO TABLE @DATA(lt_p).
  ENDMETHOD.
ENDCLASS.
`;
    const objs = extractObjectsFromAbap(abap);
    assert.ok(objs.includes('MARA'));
    assert.ok(objs.includes('BSEG'));
    assert.ok(objs.includes('BAPI_BILLINGDOC_GETDETAIL'));
    assert.ok(objs.includes('I_PRODUCTTP_2'));
    assert.ok(!objs.includes('VBAK'), 'full-line comments must be stripped');
    assert.ok(!objs.includes('KNA1'), 'inline comments must be stripped');
    assert.ok(!objs.includes('ZCUSTOM_TABLE'), 'customer Z* objects must be excluded');
  });

  it('parses CSV/TXT object lists cleanly and deduplicates entries', () => {
    const objs = parseObjectList('OBJECT_NAME\nmara, BSEG; "I_PRODUCT"\nMARA\nZ_LOCAL_OBJ');
    assert.deepEqual(objs, ['MARA', 'BSEG', 'I_PRODUCT']);
  });

  it('scans the example ABAP class directory', () => {
    const res = scanWorkspace({ targetPath: path.join(repoRoot, 'examples') });
    assert.equal(res.scannedFiles.length, 1);
    assert.ok(res.objects.includes('MARA'));
    assert.ok(res.objects.includes('BAPI_BILLINGDOC_GETDETAIL'));
    assert.ok(res.objects.includes('I_PRODUCTTP_2'));
  });

  it('renders a GitHub Job Summary table with clickable Clean Core and migration links', () => {
    const md = buildSummaryMarkdown(
      {
        snapshot: { seq: 4, contentSha256: 'eb3f056109480587b5ae770c49a3329b' },
        summary: {
          totalChecked: 2,
          releasedCount: 1,
          successorAvailableCount: 1,
          notReleasedCount: 0,
          unknownCount: 0,
          cleanCorePercent: 50,
        },
        lockedCount: 0,
        items: [
          {
            objectKey: 'MARA',
            sapObjectType: 'TABL',
            slug: 'mara',
            verdict: 'SUCCESSOR_AVAILABLE',
            successors: [{ objectKey: 'I_PRODUCT', slug: 'i-product' }],
          },
          {
            objectKey: 'I_PRODUCTTP_2',
            sapObjectType: 'BDEF',
            slug: 'i-producttp-2',
            verdict: 'RELEASED',
            successors: [],
          },
        ],
      },
      ['MARA', 'I_PRODUCTTP_2'],
      'https://erppreflight.com'
    );
    assert.ok(md.includes('**50%**'));
    assert.ok(md.includes('https://erppreflight.com/en/sap/clean-core/mara'));
    assert.ok(md.includes('https://erppreflight.com/en/sap/cloud/migration/mara'));
    assert.ok(md.includes('?bulk=MARA%2CI_PRODUCTTP_2#bulk-check'));
  });
});
