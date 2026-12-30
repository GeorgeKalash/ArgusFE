import { Grid } from '@mui/material'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useContext, useEffect } from 'react'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { InventoryRepository } from '@argus/repositories/src/repositories/InventoryRepository'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { ResourceLookup } from '@argus/shared-ui/src/components/Shared/ResourceLookup'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'
import CustomDateTimePicker from '@argus/shared-ui/src/components/Inputs/CustomDateTimePicker'
import { formatDateFromISO } from '@argus/shared-domain/src/lib/date-helper'

const SalesPriceListForm = ({ labels, maxAccess, record }) => {
  const { postRequest, getRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const invalidate = useInvalidate({
    endpointId: SaleRepository.Sales.page
  })

  const { formik } = useForm({
    maxAccess,
    initialValues: {
      recordId: null,
      sku: '',
      itemId: null,
      itemName: '',
      muId: null,
      currencyId: null,
      plId: null,
      priceType: null,
      valueType: '',
      value: null,
      minPrice: null
    },
    validateOnChange: true,
    validationSchema: yup.object({
      itemId: yup.number().required(),
      currencyId: yup.number().required(),
      priceType: yup.number().required(),
      valueType: yup.number().required(),
      plId: yup.number().required(),
      muId: yup.number().required(),
      value: yup.number().required()
    }),
    onSubmit: async obj => {
      const res = await postRequest({
        extension: SaleRepository.Sales.set,
        record: JSON.stringify(obj)
      })

      if (!obj.recordId) {
        toast.success(platformLabels.Added)
        formik.setFieldValue('recordId', res.recordId)
      } else toast.success(platformLabels.Edited)

      invalidate()
    }
  })

  const editMode = !!(record?.recordId || formik?.values?.recordId)

  useEffect(() => {
    ;(async function () {
      if (editMode) {
        const res = await getRequest({
          extension: SaleRepository.Sales.get,
          parameters: `_itemId=${record.itemId}&_currencyId=${record.currencyId}&_plId=${record.plId}&_muId=${record.muId}`
        })

        res.record && formik.setValues({
          ...res.record,
          dateLastModified: res.record.dateLastModified
            ? formatDateFromISO(res.record.dateLastModified)
            : null
        })
      }
    })()
  }, [])

  return (
    <FormShell form={formik} resourceId={ResourceIds.SalesList} maxAccess={maxAccess} editMode={editMode}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <ResourceLookup
                endpointId={InventoryRepository.Item.snapshot}
                name='itemId'
                label={labels.sku}
                valueField='sku'
                displayField='name'
                readOnly={editMode}
                valueShow='sku'
                secondValueShow='itemName'
                form={formik}
                required
                columnsInDropDown={[
                  { key: 'sku', value: 'SKU' },
                  { key: 'name', value: 'Name' }
                ]}
                onChange={(_, newValue) => {
                  formik.setFieldValue('itemId', newValue?.recordId || null)
                  formik.setFieldValue('itemName', newValue?.name || '')
                  formik.setFieldValue('sku', newValue?.sku || '')
                  formik.setFieldValue('msId', newValue?.msId || null)
                }}
                errorCheck={'itemId'}
                maxAccess={maxAccess}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={SystemRepository.Currency.qry}
                name='currencyId'
                label={labels.currency}
                valueField='recordId'
                readOnly={editMode}
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('currencyId', newValue?.recordId || null)
                }}
                error={formik.touched.currencyId && Boolean(formik.errors.currencyId)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={SaleRepository.PriceLevel.qry}
                name='plId'
                label={labels.priceLevel}
                valueField='recordId'
                readOnly={editMode}
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('plId', newValue?.recordId || null)
                }}
                error={formik.touched.plId && Boolean(formik.errors.plId)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={formik.values.msId && InventoryRepository.MeasurementUnit.qry}
                parameters={`_msId=${formik.values.msId}`}
                name='muId'
                label={labels.muName}
                valueField='recordId'
                readOnly={editMode}
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('muId', newValue?.recordId || null)
                }}
                error={formik.touched.muId && Boolean(formik.errors.muId)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                datasetId={DataSets.PRICE_TYPE}
                name='priceType'
                label={labels.priceType}
                valueField='key'
                required
                displayField='value'
                values={formik.values}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('priceType', newValue?.key || null)
                }}
                error={formik.touched.priceType && Boolean(formik.errors.priceType)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                datasetId={DataSets.VALUE_TYPE}
                name='valueType'
                label={labels.valueType}
                valueField='key'
                required
                displayField='value'
                values={formik.values}
                maxAccess={maxAccess}
                onChange={(_, newValue) => {
                  formik.setFieldValue('valueType', newValue?.key || null)
                }}
                error={formik.touched.valueType && Boolean(formik.errors.valueType)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomNumberField
                name='value'
                label={labels.value}
                required
                value={formik?.values?.value}
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('value', null)}
                decimalScale={3}
                error={formik.touched.value && Boolean(formik.errors.value)}
                allowNegative={false}
                maxLength={12}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomDateTimePicker
                name='dateLastModified'
                label={labels?.dateLastModified}
                value={formik.values.dateLastModified}
                maxAccess={maxAccess}
                readOnly
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </FormShell>
  )
}

export default SalesPriceListForm
