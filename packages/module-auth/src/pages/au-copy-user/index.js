import { ImmediateWindow } from '@argus/shared-providers/src/providers/windows'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import CopyUserForm from './Form/CopyUserForm'

const CopyUser = () => {
  return (
    <ImmediateWindow
      datasetId={ResourceIds.CopyUser}
      labelKey={'copyUser'}
      Component={CopyUserForm}
      height={250}
      width={500}
    />
  )
}

export default CopyUser