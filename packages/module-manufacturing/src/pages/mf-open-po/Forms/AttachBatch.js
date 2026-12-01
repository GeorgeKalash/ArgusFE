import { Grid } from '@mui/material'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { ManufacturingRepository } from '@argus/repositories/src/repositories/ManufacturingRepository'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'

export default function AssignBatchForm({ labels, maxAccess, onSave, window }) {
  const { formik } = useForm({
    initialValues: {
      batchId: null
    },
    maxAccess,
    validationSchema: yup.object({
      batchId: yup.number().required()
    }),
    onSubmit: async ({ batchId }) => {
      await onSave(batchId)
      window.close()
    }
  })

  return (
    <FormShell resourceId={ResourceIds.OpenProductionOrder} form={formik} maxAccess={maxAccess} editMode={false}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={ManufacturingRepository.ProductionBatch.qry}
                name='batchId'
                label={labels.productionBatch}
                valueField='recordId'
                displayField={['reference', 'name']}
                columnsInDropDown={[
                  { key: 'reference', value: 'Reference' },
                  { key: 'name', value: 'Name' }
                ]}
                values={formik.values}
                required
                maxAccess={maxAccess}
                onChange={(_, newValue) => formik.setFieldValue('batchId', newValue?.recordId || null)}
                error={formik.touched.batchId && Boolean(formik.errors.batchId)}
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </FormShell>
  )
}