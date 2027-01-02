import type { Blueprint } from '../../common/core/contracts'
import { configureLifePathFields, configureSyndromeFields } from './runtime'

export default function configure(blueprint: Blueprint) {
  return { ...blueprint, editView: configureSyndromeFields(configureLifePathFields(blueprint.editView)) }
}
