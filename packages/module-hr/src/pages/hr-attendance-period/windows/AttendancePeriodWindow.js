import { useState } from 'react'
import CustomTabPanel from '@argus/shared-ui/src/components/Shared/CustomTabPanel'
import { CustomTabs } from '@argus/shared-ui/src/components/Shared/CustomTabs'
import PeriodForm from '../forms/PeriodForm'
import EmployeeForm from '../forms/EmployeeForm'

export default function AttendancePeriodWindow({ labels, maxAccess, obj, recordId}) {
  const [activeTab, setActiveTab] = useState(0)
  const [store, setStore] = useState({
    recordId,
    fiscalYear: obj?.fiscalYear ?? null,
    periodId: obj?.periodId ?? null,
    isPosted: false
  })

  const tabs = [
    { label: labels.attendancePeriod },
    { label: labels.employees, disabled: !store.recordId }
  ]
  return (
    <>
      <CustomTabs tabs={tabs} activeTab={activeTab} setActiveTab={setActiveTab} maxAccess={maxAccess} />
      <CustomTabPanel index={0} value={activeTab} maxAccess={maxAccess}>
        <PeriodForm labels={labels} maxAccess={maxAccess} store={store} setStore={setStore} />
      </CustomTabPanel>
      <CustomTabPanel index={1} value={activeTab} maxAccess={maxAccess}>
        <EmployeeForm labels={labels} maxAccess={maxAccess} store={store} />
      </CustomTabPanel>
    </>
  )
} 