import { Grid } from '@mui/material'
import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useInvalidate } from '@argus/shared-hooks/src/hooks/resource'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import { EmployeeRepository } from '@argus/repositories/src/repositories/EmployeeRepository'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'

export default function HRDimensionValueForm({ labels, maxAccess, dimNum, id }) {
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)

  const invalidate = useInvalidate({
    endpointId: EmployeeRepository.EmployeeDimensionValue.qry
  })

  const initialValues = {
    id: null,
    dimension: dimNum,
    reference: '',
    name: ''
  }

  const { formik } = useForm({
    initialValues,
    maxAccess,
    validationSchema: yup.object({
      name: yup.string().required(),
      id: yup.number().min(1).max(999).required()
    }),
    onSubmit: async obj => {
      await postRequest({
        extension: EmployeeRepository.EmployeeDimensionValue.set,
        record: JSON.stringify(obj)
      })
      toast.success(platformLabels.Updated)
      invalidate()
      window.close()
    }
  })
  const editMode = !!formik.values.recordId

  useEffect(() => {
    ;(async function () {
      if (id) {
        const res = await getRequest({
          extension:  EmployeeRepository.EmployeeDimensionValue.get,
          parameters: `_dimension=${dimNum}&_id=${id}`
        })

        formik.setValues(res.record)
      }
    })()
  }, [id])

  return (
    <FormShell resourceId={ResourceIds.HRDimensionValue} form={formik} maxAccess={maxAccess} editMode={editMode} isInfo={false} onClear={() => formik.resetForm({ values: initialValues  })}>    
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomNumberField
                name='id'
                label={labels.id}
                value={formik.values.id}
                required
                maxAccess={maxAccess}
                maxLength='30'
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('id', '')}
                error={formik.touched.id && Boolean(formik.errors.id)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                name='reference'
                label={labels.reference}
                value={formik.values.reference}
                maxAccess={maxAccess}
                maxLength='10'
                onChange={formik.handleChange}
                onClear={() => formik.setFieldValue('reference', '')}
                error={formik.touched.reference && Boolean(formik.errors.reference)}
              />
            </Grid>
            <Grid item xs={12}>
              <CustomTextField
                name='name'
                label={labels.name}
                value={formik.values.name}
                required
                maxLength='50'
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
