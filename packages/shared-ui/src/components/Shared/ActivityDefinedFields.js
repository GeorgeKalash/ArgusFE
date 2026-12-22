import { Grid } from '@mui/material'
import toast from 'react-hot-toast'
import { useContext, useEffect, useState } from 'react'
import { VertLayout } from '@argus/shared-ui/src/components/Layouts/VertLayout'
import { Grow } from '@argus/shared-ui/src/components/Layouts/Grow'
import { useForm } from '@argus/shared-hooks/src/hooks/form'
import { ControlContext } from '@argus/shared-providers/src/providers/ControlContext'
import { RequestsContext } from '@argus/shared-providers/src/providers/RequestsContext'
import { SystemRepository } from '@argus/repositories/src/repositories/SystemRepository'
import useSetWindow from '@argus/shared-hooks/src/hooks/useSetWindow'
import Form from '@argus/shared-ui/src/components/Shared/Form'
import CustomTextField from '@argus/shared-ui/src/components/Inputs/CustomTextField'
import CustomNumberField from '@argus/shared-ui/src/components/Inputs/CustomNumberField'
import CustomDatePicker from '@argus/shared-ui/src/components/Inputs/CustomDatePicker'
import { formatDateFromApi, formatDateToApi } from '@argus/shared-domain/src/lib/date-helper'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import useResourceParams from '@argus/shared-hooks/src/hooks/useResourceParams'
import { CommonContext } from '@argus/shared-providers/src/providers/CommonContext'
import { DataSets } from '@argus/shared-domain/src/resources/DataSets'
import { useError } from '@argus/shared-providers/src/providers/error'

const getFieldName = udfId => `udf_${udfId}`

export default function ActivityDefinedFields({ functionId, recordId, disabledSubmit, window }) {
  const { platformLabels } = useContext(ControlContext)
  const { getRequest, postRequest } = useContext(RequestsContext)
  const { getAllKvsByDataset } = useContext(CommonContext)
  const [fields, setFields] = useState([])
  const { stack: stackError } = useError()

  useSetWindow({ title: platformLabels.ActivityDefinedFields, window })

  const { access: maxAccess } = useResourceParams({
    datasetId: ResourceIds.ActivityDefinedFields
  })

  const { formik } = useForm({
    initialValues: {},
    onSubmit: async values => {
      const items = fields.map(field => {
        const value = values[getFieldName(field.udfId)]
        const isEmpty = value === '' || value === null || value === undefined
        const isDate = field.typeName.includes('date')

        return {
          udfId: field.udfId,
          value: isEmpty ? '' : String(isDate ? formatDateToApi(value) : value)
        }
      })

      await postRequest({
        extension: SystemRepository.ActivityUserDefinedField.set2,
        record: JSON.stringify({ functionId, recordId, items })
      })

      toast.success(platformLabels.Updated)
    }
  })

  async function getFieldType() {
    return new Promise((resolve, reject) => {
      getAllKvsByDataset({
        _dataset: DataSets.FIELD_TYPE,
        callback: result => {
          if (result) resolve(result)
          else reject()
        }
      })
    })
  }

  useEffect(() => {
    ;(async function () {
      if (!functionId) return
      const definitions = await getRequest({
        extension: SystemRepository.UserDefinedFieldLabel.qry,
        parameters: `_functionId=${functionId}`
      })

      if (!definitions?.list?.length) {
        window.close()
        stackError({
          message: platformLabels.NoUserDefinedFieldsAssigned
        })

        return
      }

      const [fieldTypes, saved] = await Promise.all([
        getFieldType(),
        getRequest({
          extension: SystemRepository.ActivityUserDefinedField.qry,
          parameters: `_functionId=${functionId}&_recordId=${recordId}`
        })
      ])

      const definitionList = definitions.list.map(field => ({
        ...field,
        typeName: fieldTypes.find(type => String(type.key) === String(field.dataType))?.value?.toLowerCase() || ''
      }))

      const values = definitionList.reduce((acc, field) => {
        const value = saved?.list?.find(item => item.udfId === field.udfId)?.value
        const isDate = field.typeName.includes('date')

        acc[getFieldName(field.udfId)] = isDate ? (value ? formatDateFromApi(value) : null) : value ?? null

        return acc
      }, {})

      formik.setValues(values)
      setFields(definitionList)
    })()
  }, [])

  const renderField = ({ udfId, typeName, size, label }) => {
    const name = getFieldName(udfId)

    const commonProps = {
      name,
      label,
      value: formik.values[name],
      maxAccess,
      readOnly: disabledSubmit
    }

    switch (true) {
      case typeName.includes('number'):
        return (
          <CustomNumberField
            {...commonProps}
            maxLength={size || undefined}
            onChange={(_, value) => formik.setFieldValue(name, value)}
            onClear={() => formik.setFieldValue(name, null)}
          />
        )
      case typeName.includes('date'):
        return (
          <CustomDatePicker
            {...commonProps}
            onChange={formik.setFieldValue}
            onClear={() => formik.setFieldValue(name, null)}
          />
        )
      default:
        return (
          <CustomTextField
            {...commonProps}
            value={formik.values[name] || ''}
            maxLength={size || undefined}
            onChange={formik.handleChange}
            onClear={() => formik.setFieldValue(name, '')}
          />
        )
    }
  }

  return (
    <Form onSave={formik.handleSubmit} maxAccess={maxAccess} editMode={true} disabledSubmit={disabledSubmit}>
      <VertLayout>
        <Grow>
          <Grid container spacing={2}>
            {fields.map(field => (
              <Grid item xs={12} key={field.udfId}>
                {renderField(field)}
              </Grid>
            ))}
          </Grid>
        </Grow>
      </VertLayout>
    </Form>
  )
}

ActivityDefinedFields.width = 650
ActivityDefinedFields.height = 500