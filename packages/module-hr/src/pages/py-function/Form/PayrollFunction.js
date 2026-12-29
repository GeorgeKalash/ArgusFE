import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { PayrollRepository } from '@argus/repositories/src/repositories/PayrollRepository'
import CustomTextArea from '@argus/shared-ui/src/components/Inputs/CustomTextArea'

export default function PayrollFunctionForm({ labels, maxAccess, recordId }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const invalidate = useInvalidate({
    endpointId: PayrollRepository.PayrollFunction.page
  })

  const { formik } = useForm({
    initialValues: {
      recordId,
      signature: '',
      formula: ''
    },
    maxAccess,
    validationSchema: yup.object({
      signature: yup.string().required(),
      formula: yup.string().required()
    }),
    onSubmit: async obj => {
      const res = await postRequest({
        extension: PayrollRepository.PayrollFunction.set,
        record: JSON.stringify(obj)
      })

      toast.success(!obj.recordId ? platformLabels.Added : platformLabels.Edited)

      formik.setFieldValue('recordId', res.recordId)
      invalidate()
    }
  })

  const editMode = !!formik.values.recordId

  useEffect(() => {
    ;(async function () {
      if (recordId) {
        const res = await getRequest({
          extension: PayrollRepository.PayrollFunction.get,
          parameters: `_recordId=${recordId}`
        })

        formik.setValues(res.record)
      }
    })()
  }, [])

  return (
    <FormShell resourceId={ResourceIds.PayrollFunctions} form={formik} maxAccess={maxAccess} editMode={editMode}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomTextField
                name='signature'
                label={labels.signature}
                value={formik.values.signature}
                required
                readOnly={editMode}
                maxLength='100'
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('signature', '')}
                error={formik.touched.signature && Boolean(formik.errors.signature)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextArea
                name='formula'
                label={labels.formula}
                value={formik.values.formula}
                required
                maxLength='200'
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('formula', '')}
                error={formik.touched.formula && Boolean(formik.errors.formula)}
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </FormShell>
  )
}