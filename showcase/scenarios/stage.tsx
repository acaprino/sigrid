// Preserve the exercise while changing preview device or theme. A deliberate restart remounts it.
import { useState, type ComponentType } from 'react'
import { Badge, Button, Column, ScrollArea, Separator, Split, Text } from '../../src/primitives'
import type { CaseId, Exercise } from './catalog'
import { LauncherExample } from '../launch-examples'
import * as access from './access'
import * as setup from './setup'
import * as search from './search'
import * as preferences from './preferences'
import * as documents from './documents'
import * as teamwork from './teamwork'
import * as shopping from './shopping'
import * as money from './money'
import * as subscriptions from './subscriptions'
import * as trips from './trips'
import * as media from './media'
import * as learning from './learning'

export const screens: Record<CaseId, ComponentType> = {
  '001': access.Case001,
  '002': access.Case002,
  '003': access.Case003,
  '004': access.Case004,
  '005': access.Case005,
  '006': access.Case006,
  '007': access.Case007,
  '008': access.Case008,
  '009': access.Case009,
  '010': access.Case010,
  '011': setup.Case011,
  '012': setup.Case012,
  '013': setup.Case013,
  '014': setup.Case014,
  '015': setup.Case015,
  '016': setup.Case016,
  '017': setup.Case017,
  '018': setup.Case018,
  '019': setup.Case019,
  '020': setup.Case020,
  '021': search.Case021,
  '022': search.Case022,
  '023': search.Case023,
  '024': search.Case024,
  '025': search.Case025,
  '026': search.Case026,
  '027': search.Case027,
  '028': search.Case028,
  '029': search.Case029,
  '030': search.Case030,
  '031': preferences.Case031,
  '032': preferences.Case032,
  '033': preferences.Case033,
  '034': preferences.Case034,
  '035': preferences.Case035,
  '036': preferences.Case036,
  '037': preferences.Case037,
  '038': preferences.Case038,
  '039': preferences.Case039,
  '040': preferences.Case040,
  '041': documents.Case041,
  '042': documents.Case042,
  '043': documents.Case043,
  '044': documents.Case044,
  '045': documents.Case045,
  '046': documents.Case046,
  '047': documents.Case047,
  '048': documents.Case048,
  '049': documents.Case049,
  '050': documents.Case050,
  '051': teamwork.Case051,
  '052': teamwork.Case052,
  '053': teamwork.Case053,
  '054': teamwork.Case054,
  '055': teamwork.Case055,
  '056': teamwork.Case056,
  '057': teamwork.Case057,
  '058': teamwork.Case058,
  '059': teamwork.Case059,
  '060': teamwork.Case060,
  '061': shopping.Case061,
  '062': shopping.Case062,
  '063': shopping.Case063,
  '064': shopping.Case064,
  '065': shopping.Case065,
  '066': shopping.Case066,
  '067': shopping.Case067,
  '068': shopping.Case068,
  '069': shopping.Case069,
  '070': shopping.Case070,
  '071': money.Case071,
  '072': money.Case072,
  '073': money.Case073,
  '074': money.Case074,
  '075': money.Case075,
  '076': money.Case076,
  '077': money.Case077,
  '078': money.Case078,
  '079': money.Case079,
  '080': money.Case080,
  '081': subscriptions.Case081,
  '082': subscriptions.Case082,
  '083': subscriptions.Case083,
  '084': subscriptions.Case084,
  '085': subscriptions.Case085,
  '086': subscriptions.Case086,
  '087': subscriptions.Case087,
  '088': subscriptions.Case088,
  '089': subscriptions.Case089,
  '090': subscriptions.Case090,
  '091': trips.Case091,
  '092': trips.Case092,
  '093': trips.Case093,
  '094': trips.Case094,
  '095': trips.Case095,
  '096': trips.Case096,
  '097': trips.Case097,
  '098': trips.Case098,
  '099': trips.Case099,
  '100': trips.Case100,
  '101': media.Case101,
  '102': media.Case102,
  '103': media.Case103,
  '104': media.Case104,
  '105': media.Case105,
  '106': media.Case106,
  '107': media.Case107,
  '108': media.Case108,
  '109': media.Case109,
  '110': media.Case110,
  '111': learning.Case111,
  '112': learning.Case112,
  '113': learning.Case113,
  '114': learning.Case114,
  '115': learning.Case115,
  '116': learning.Case116,
  '117': learning.Case117,
  '118': learning.Case118,
  '119': learning.Case119,
  '120': learning.Case120,
  '121': LauncherExample,
}

export function ScenarioPreview({ exercise }: { exercise: Exercise }) {
  const Screen = screens[exercise.id as CaseId]
  return (
    <div className="relative h-52 overflow-hidden wrap-anywhere">
      <div className="absolute inset-x-0 top-0 origin-top-left scale-75 w-4/3 rtl:origin-top-right">
        <Column gap="sm">
          <Screen />
        </Column>
      </div>
    </div>
  )
}

export default function Scenario({ exercise }: { exercise: Exercise }) {
  const [run, restart] = useState(0)
  const Screen = screens[exercise.id as CaseId]
  return (
    <ScrollArea fill aria-label={'Scenario ' + exercise.id} pad="lg">
      <div className="mx-auto w-full max-w-xl wrap-anywhere" data-scenario={exercise.id}>
        <Column gap="md">
          <Split gap="sm">
            <Badge variant="secondary">{exercise.pattern}</Badge>
            <Button
              size="sm"
              variant="ghost"
              onAction={() => {
                if (exercise.id === '013') setup.clearSetup()
                restart((i) => i + 1)
              }}
            >
              Restart
            </Button>
          </Split>
          <Text as="p" variant="strong">
            {exercise.goal}
          </Text>
          <Text as="p" variant="note">
            Local simulation · Sample data
          </Text>
          <Separator decorative />
          <Screen key={run} />
        </Column>
      </div>
    </ScrollArea>
  )
}
