CLASS zcl_sample_legacy DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS read_material_and_billing.
ENDCLASS.

CLASS zcl_sample_legacy IMPLEMENTATION.
  METHOD read_material_and_billing.
    " Classic table read (unreleased in ABAP Cloud -> successor I_PRODUCT)
    SELECT matnr, mtart FROM mara INTO TABLE @DATA(lt_materials) UP TO 10 ROWS.

    " Classic FI table read (successor I_OPERATIONALACCTGDOCITEM)
    SELECT belnr, buzei FROM bseg INTO TABLE @DATA(lt_items) UP TO 10 ROWS.

    " Unreleased BAPI call (successor I_BILLINGDOCUMENT)
    CALL FUNCTION 'BAPI_BILLINGDOC_GETDETAIL'
      EXPORTING
        billingdocument = '0090000001'.

    " Released ABAP Cloud CDS / RAP BO (Tier 1 Clean Core)
    SELECT product FROM i_producttp_2 INTO TABLE @DATA(lt_cloud_products) UP TO 10 ROWS.
  ENDMETHOD.
ENDCLASS.
