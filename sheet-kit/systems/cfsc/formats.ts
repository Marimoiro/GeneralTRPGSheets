import { ccfoliaFormat } from '../../common/formats/ccfolia'
import { udonariumFormat } from '../../common/formats/udonarium'
import token from './token'
import palette from './palette'

export default [ccfoliaFormat(token, palette), udonariumFormat(token, 'ChaosFlare', palette)] as const
