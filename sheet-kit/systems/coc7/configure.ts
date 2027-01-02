import type { Blueprint } from '../../common/core/contracts'
import { defaultSkills } from '../cthulhu/runtime'

export default function configure(blueprint: Blueprint) {
  return { ...blueprint, initialData: { ...blueprint.initialData, skills: defaultSkills(7) } }
}
