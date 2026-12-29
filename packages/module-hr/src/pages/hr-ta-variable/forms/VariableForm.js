import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import * as yup from 'yup'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { TimeAttendanceRepository } from '@argus/repositories/src/repositories/TimeAttendanceRepository'
import { nonReservedIdentifierSchema } from '@argus/shared-utils/src/utils/nonReservedIdentifier'

export default function VariableForm({ labels, maxAccess, variable }) {
  const { platformLabels } = useContext(ControlContext)
  const { getRequest, postRequest } = useContext(RequestsContext)

  const invalidate = useInvalidate({
    endpointId: TimeAttendanceRepository.Variable.page
  })

  const initialValues = {
    variable: '',
    name: ''
  }

  const { formik } = useForm({
    initialValues,
    validationSchema: yup.object({
      variable: nonReservedIdentifierSchema.required(),
      name: yup.string().required()
    }),
    onSubmit: async obj => {
      await postRequest({
        extension: TimeAttendanceRepository.Variable.set,
        record: JSON.stringify(obj)
      })

      toast.success(!obj.recordId ? platformLabels.Added : platformLabels.Edited)
      !obj.recordId && formik.setFieldValue('recordId', obj.variable)

      invalidate()
    }
  })

  const editMode = !!formik.values.recordId

  useEffect(() => {
    ;(async function () {
      if (variable) {
        const res = await getRequest({
          extension: TimeAttendanceRepository.Variable.get,
          parameters: `_variable=${variable}`
        })

        formik.setValues({ ...res.record, recordId: res?.record?.variable })
      }
    })()
  }, [])

  return (
    <FormShell resourceId={ResourceIds.EmployeeVariable} form={formik} maxAccess={maxAccess} editMode={editMode} onClear={() => formik.resetForm({values: initialValues})}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomTextField
                name='variable'
                label={labels.variable}
                value={formik.values.variable}
                required
                maxLength='20'
                readOnly={editMode}
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('variable', '')}
                error={formik.touched.variable && Boolean(formik.errors.variable)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                name='name'
                label={labels.name}
                value={formik.values.name}
                required
                maxLength='30'
                maxAccess={maxAccess}
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('name', '')}
                error={formik.touched.name && Boolean(formik.errors.name)}
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </FormShell>
  )
}