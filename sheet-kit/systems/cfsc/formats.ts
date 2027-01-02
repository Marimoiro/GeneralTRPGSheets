import { ccfoliaFormat } from '../../common/formats/ccfolia'
import { udonariumFormat } from '../../common/formats/udonarium'
import token from './token'

export default [ccfoliaFormat(token), udonariumFormat(token, 'ChaosFlare')] as const
