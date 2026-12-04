import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import { Grid } from '@mui/material'
import toast from 'react-hot-toast'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Fixed } from '@argus/shared-ui/src/components/Layouts/Fixed'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { roundTo } from '@argus/shared-domain/src/lib/numberField-helper'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'

export default function RawMaterialReplacementForm({ labels, maxAccess, row, window }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const invalidate = useInvalidate({
    endpointId: ManufacturingRepository.OpenPORawMaterial.qry
  })

  const required = parseFloat(row?.qty) || 0
  const available = parseFloat(row?.onHand) || 0
  const needed = required > available ? roundTo(required - available, 3) : 0

  const { formik } = useForm({
    initialValues: { replacements: [] },
    validationSchema: yup.object({
      replacements: yup
        .array()
        .of(
          yup.object({
            qty: yup
              .number()
              .nullable()
              .test('qty-required', function (value) {
                return !this.parent.checked || (parseFloat(value) || 0) > 0
              })
              .test('qty-within-available', function (value) {
                const { checked, onhand } = this.parent

                return !checked || (parseFloat(value) || 0) <= (parseFloat(onhand) || 0)
              })
          })
        )
    }),
    onSubmit: async values => {
      if (exceeded) return

      const selected = values.replacements.filter(item => item.checked)

      const items = selected.map(item => ({
        rmId: row.rmId,
        seqNo: 0,
        appliedRMId: item.itemId,
        qty: parseFloat(item.qty)
      }))

      const itemsTotal = selected.reduce((sum, item) => sum + (parseFloat(item.qty) || 0), 0)

      await postRequest({
        extension: ManufacturingRepository.OpenPORawMaterial.set2,
        record: JSON.stringify({
          rmId: row.rmId,
          seqNo: row.seqNo,
          qty: required - itemsTotal,
          items
        })
      })

      toast.success(platformLabels.Edited)
      invalidate()
      window.close()
    }
  })

  const totalQty = roundTo(
    formik.values.replacements
      .filter(item => item.checked)
      .reduce((sum, item) => sum + (parseFloat(item.qty) || 0), 0)
  , 3)

  const remaining = roundTo(needed - totalQty, 3)
  const exceeded = remaining < 0

  async function fetchGridData() {
    const response = await getRequest({
      extension: ManufacturingRepository.RawMaterialReplacement.qry,
      parameters: `_itemId=${row.rmId}`
    })

    return (response?.list || []).map((item, index) => ({
      ...item,
      id: index + 1,
      checked: false,
      qty: null
    }))
  }

  useEffect(() => {
    fetchGridData().then(list => formik.setFieldValue('replacements', list))
  }, [])

  const columns = [
    {
      component: 'checkbox',
      flex: 0.3,
      label: ' ',
      name: 'checked',
      async onChange({ row: { update, newRow } }) {
        if (!newRow.checked) update({ qty: null })
      }
    },
    {
      component: 'textfield',
      label: labels.replacement,
      name: 'sku',
      props: { readOnly: true }
    },
    {
      component: 'textfield',
      label: labels.replacement,
      name: 'itemName',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.available,
      name: 'onhand',
      props: { readOnly: true }
    },
    {
      component: 'numberfield',
      label: labels.qty,
      name: 'qty',
      props: { allowNegative: false },
      propsReducer({ row, props }) {
        return { ...props, readOnly: !row.checked }
      }
    }
  ]

  return (
    <Form onSave={formik.handleSubmit} maxAccess={maxAccess} editMode={false}>
      <VertLayout>
        <Fixed>
          <Grid container spacing={2}>
            <Grid item xs={4}>
              <CustomTextField
                name='rawMaterial'
                label={labels.rawMaterial}
                value={row?.rmSku}
                maxAccess={maxAccess}
                readOnly
              />
            </Grid>
            <Grid item xs={4}>
              <CustomNumberField
                name='required'
                label={labels.required}
                value={required}
                maxAccess={maxAccess}
                readOnly
              />
            </Grid>
            <Grid item xs={4}>
              <CustomNumberField
                name='remaining'
                label={labels.remaining}
                value={remaining}
                maxAccess={maxAccess}
                error={exceeded}
                readOnly
              />
            </Grid>
          </Grid>
        </Fixed>
        <Grow>
          <DataGrid
            onChange={value => formik.setFieldValue('replacements', value)}
            value={formik.values.replacements}
            error={formik.errors.replacements}
            columns={columns}
            maxAccess={maxAccess}
            name='replacements'
            allowDelete={false}
            allowAddNewLine={false}
          />
        </Grow>
      </VertLayout>
    </Form>
  )
}

RawMaterialReplacementForm.width = 850
RawMaterialReplacementForm.height = 480