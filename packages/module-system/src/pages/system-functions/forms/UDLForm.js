import { useContext, useEffect } from 'react'
import * as yup from 'yup'
import toast from 'react-hot-toast'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'
import { DataGrid } from '@argus/shared-ui/src/components/Shared/DataGrid'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import FormShell from '@argus/shared-ui/src/components/Shared/FormShell'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'

export default function UDLForm({ labels, maxAccess, row }) {
  const { functionId, udfCount } = row
  const { platformLabels } = useContext(ControlContext)
  const { getRequest, postRequest } = useContext(RequestsContext)
  const rowCount = Number(udfCount) || 0

  const buildRows = (list = []) =>
    Array.from({ length: rowCount }, (_, index) => ({
      dataType: null,
      size: null,
      label: '',
      ...list.find(item => item.udfId === index + 1),
      id: index + 1
    }))

  const initialValues = {
    functionId,
    labelId: null,
    labels: buildRows()
  }

  const { formik } = useForm({
    initialValues,
    maxAccess,
    validationSchema: yup.object({
      labels: yup.array().of(
        yup.object().shape({
          dataType: yup.number().required(),
          size: yup.number().max(32767).required(),
          label: yup.string().required(),
        })
      )
    }),
    onSubmit: async obj => {
      const payload = {
        functionId,
        items: (obj.labels || []).map((item, index) => ({ ...item, udfId: index + 1 }))
      }

      await postRequest({
        extension: SystemRepository.UserDefinedFieldLabel.set2,
        record: JSON.stringify(payload)
      })

      toast.success(platformLabels.Updated)
    }
  })

  const columns = [
    {
      component: 'resourcecombobox',
      label: labels.dataType,
      name: 'dataType',
      props: {
        datasetId: DataSets.FIELD_TYPE,
        valueField: 'key',
        displayField: 'value',
        mapping: [
         { from: 'key', to: 'dataType' },
         { from: 'value', to: 'dataTypeName' }
        ]
      }
    },
    {
      component: 'numberfield',
      label: labels.size,
      name: 'size',
      props: { decimalScale: 0 }
    },
    {
      component: 'textfield',
      label: labels.label,
      name: 'label',
      props: { maxLength: 30}
    }
  ]
  
  useEffect(() => {
    ;(async function () {
      if (!functionId) return

      const { list } = await getRequest({
        extension: SystemRepository.UserDefinedFieldLabel.qry,
        parameters: `_functionId=${functionId}`
      })

      formik.setFieldValue('labels', buildRows(list))
    })()
  }, [])

  return (
    <FormShell 
      resourceId={ResourceIds.UserDefinedFieldLabel} 
      form={formik} 
      maxAccess={maxAccess} 
      isInfo={false} 
      isSavedClear={false} 
      editMode={true}
      onClear={() => formik.resetForm({values: initialValues})}>

    <VertLayout>
        <Grow>
          <DataGrid
            name='udfLabels'
            onChange={value => formik.setFieldValue('labels', value)}
            columns={columns}
            value={formik.values.labels}
            error={formik.errors.labels}
            maxAccess={maxAccess}
            allowAddNewLine={false}
            allowDelete={false}
          />
        </Grow>
      </VertLayout>
    </FormShell>
  )
}