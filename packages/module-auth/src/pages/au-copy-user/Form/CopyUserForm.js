import { Grid } from '@mui/material'
import { useContext } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import ResourceComboBox from '@argus/shared-ui/src/components/Shared/ResourceComboBox'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import { AccessControlRepository } from '@argus/repositories/src/repositories/AccessControlRepository'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import { useError } from '@argus/shared-providers/src/providers/error'

export default function CopyUserForm({ _labels, access }) {
  const { postRequest } = useContext(RequestsContext)
  const { platformLabels } = useContext(ControlContext)
  const { stack: stackError } = useError()

  const initialValues = {
    fromUserId: null,
    toUserId: null
  }

  const { formik } = useForm({
    initialValues, 
    maxAccess: access,
    validationSchema: yup.object({
      fromUserId: yup.number().required(),
      toUserId: yup.number().required()
    }),
    onSubmit: async obj => {
      if (obj.fromUserId == obj.toUserId) {
        stackError({
          message: _labels.errorMessage
        })

        return
      }

      await postRequest({
        extension: AccessControlRepository.Authorization.copy,
        record: JSON.stringify({
          fromUserId: obj.fromUserId,
          toUserId: obj.toUserId
        })
      })

      toast.success(platformLabels.Saved)
      formik.resetForm({ values: initialValues })
    }
  })

  return (
    <Form onSave={formik.handleSubmit} maxAccess={access}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={SystemRepository.Users.qry}
                parameters={`_startAt=0&_size=1000&_sortBy=fullName&_filter=`}
                name='fromUserId'
                label={_labels.fromUser}
                valueField='recordId'
                displayField='email'
                values={formik.values}
                maxAccess={access}
                required
                onChange={(_, newValue) => {
                  formik.setFieldValue('fromUserId', newValue?.recordId || null)
                }}
                error={formik.touched.fromUserId && Boolean(formik.errors.fromUserId)}
              />
            </Grid>
            <Grid item xs={12}>
              <ResourceComboBox
                endpointId={SystemRepository.Users.qry}
                parameters={`_startAt=0&_size=1000&_sortBy=fullName&_filter=`}
                name='toUserId'
                label={_labels.toUser}
                valueField='recordId'
                displayField='email'
                values={formik.values}
                maxAccess={access}
                required
                onChange={(_, newValue) => {
                  formik.setFieldValue('toUserId', newValue?.recordId || null)
                }}
                error={formik.touched.toUserId && Boolean(formik.errors.toUserId)}
              />
            </Grid>
          </Grid>
        </Grow>
      </VertLayout>
    </Form>
  )
}