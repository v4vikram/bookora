import type { ComponentType } from 'react'
import type { WorldId } from '../story/types'
import { Kaksh } from './ayodhya/Kaksh'
import { Nagar } from './ayodhya/Nagar'
import { Sabha } from './ayodhya/Sabha'
import { World } from './World'

/** every place a page can happen in; `stage` is the page's stage direction */
export const WORLDS: Record<WorldId, ComponentType<{ stage?: string }>> = {
  baarish: World,
  sabha: Sabha,
  kaksh: Kaksh,
  nagar: Nagar,
}
