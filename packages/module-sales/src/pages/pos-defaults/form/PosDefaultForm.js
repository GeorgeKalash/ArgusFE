import { useContext } from 'react'
import { Grid } from '@mui/material'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { DefaultsContext } from '@argus/shared-providers/src/providers/DefaultsContext'
import { SaleRepository } from '@argus/repositories/src/repositories/SaleRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'

const PosDefaultForm = ({ _labels, access }) => {
  const { postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { systemDefaults, updateSystemDefaults } = useContext(DefaultsContext)

  const getDefaultValues = keys =>
    (systemDefaults?.list || []).reduce((acc, { key, value }) => {
      if (keys.includes(key)) acc[key] = parseInt(value, 10)
      return acc
    }, {})

  const { formik } = useForm({
    maxAccess: access,
    initialValues: getDefaultValues(['posItemPK', 'retail_plId']),
    onSubmit: values => {
      const data = Object.entries(values).map(([key, value]) =>
        value == null ? { key } : { key, value }
      )

      postRequest({
        extension: SystemRepository.Defaults.set,
        record: JSON.stringify({ SysDefaults: data })
      }).then(() => {
        toast.success(platformLabels.Edited)
        updateSystemDefaults(data)
      })
    }
  })

  return (
    <Form onSave={formik.handleSubmit} maxAccess={access}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <ResourceComboBox
                datasetId={DataSets.POS_ITEM_PRIMARY}
                name='posItemPK'
                label={_labels.posItem}
                valueField='key'
                displayField='value'
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  formik.setFieldValue('posItemPK', newValue?.key || '')
                }}
                error={formik.touched.posItemPK && Boolean(formik.errors.posItemPK)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={SaleRepository.PriceLevel.qry}
                name='retail_plId'
                label={_labels.priceLevel}
                valueField='recordId'
                displayField='name'
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                maxAccess={access}
                onChange={(_, newValue) => {
                  formik.setFieldValue('retail_plId', newValue?.recordId || '')
                }}
                error={formik.touched.retail_plId && Boolean(formik.errors.retail_plId)}
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </Form>
  )
}

export default PosDefaultForm
