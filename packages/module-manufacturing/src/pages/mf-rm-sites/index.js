import React from 'react'
import { ImmediateWindow } from '@argus/shared-providers/src/providers/windows'
import { ResourceIds } from '@argus/shared-domain/src/resources/ResourceIds'
import RMSitesForm from './Forms/RMSitesForm'

const RawMaterialSites = () => {
  return (
    <ImmediateWindow
      datasetId={ResourceIds.RawMaterialSites}
      labelKey={'rmSite'}
      Component={RMSitesForm}
      height={500}
    />
  )
}

export default RawMaterialSites
