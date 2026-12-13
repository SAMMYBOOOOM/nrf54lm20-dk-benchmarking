import '@$$emscript'
export const $U = $declare('COMPOSITE')

import * as AlarmMgr from '@em.utils/AlarmMgr.em'
import * as BoardController from '@em.utils/BoardController.em'
import * as BusyWait from '@em.utils/BusyWait.em'
import * as ButtonT from '@em.utils/ButtonT.em'
import * as CacheStats from '@nordic.mcu.nrf54/CacheStats.em'
import * as Console from '@em.lang/Console.em'
import * as Common from '@em.mcu/Common.em'
import * as ConsoleRtt from '@nordic.mcu.nrf54/ConsoleRtt.em'
import * as GpioN from '@em.hal/GpioN.em'
import * as ConsoleUart from '@nordic.mcu.nrf54/ConsoleUart3.em'
import * as Debug from '@em.lang/Debug.em'
import * as EdgeT from '@nordic.mcu.nrf54/EdgeT.em'
import * as GlobalInterrupts from '@em.arch.arm/GlobalInterrupts.em'
import * as GpioT from '@nordic.mcu.nrf54/GpioT.em'
import * as Idle from '@nordic.mcu.nrf54/Idle.em'
import * as IntrVec from '@em.arch.arm/IntrVec.em'
import * as LedT from '@em.utils/LedT.em'
import * as Mcu from '@nordic.mcu.nrf54/Mcu.em'
import * as OneShot from '@nordic.mcu.nrf54/OneShotTimer20.em'
import * as Poller from '@em.mcu/Poller.em'
import * as Rtc from '@nordic.mcu.nrf54/Rtc.em'
import * as Uptimer from '@em.utils/UptimerRtc.em'
import * as UsCounter from '@em.arch.arm/UsCounterSystick.em'

export { CacheStats, OneShot }

export const AppBut = $clone(ButtonT)
export const AppButEdge = $clone(EdgeT)
export const AppButPin = $clone(GpioT)
export const AppLed = $clone(LedT)
export const AppLedPin = $clone(GpioT)
export const AppOutPin = $clone(GpioT)
export const DbgA = $clone(GpioT)
export const DbgB = $clone(GpioT)
export const DbgC = $clone(GpioT)
export const DbgD = $clone(GpioT)
export const SysLed = $clone(LedT)
export const SysLedPin = $clone(GpioT)

export const BRD_DEFAULTS = {
    /** setting applies to {app,com,sys}Led pins */ activeLowLeds: false,
    pins: {
        appBut: <i16>-1,
        appLed: <i16>-1,
        appOut: <i16>-1,
        sysDbgA: <i16>-1,
        sysDbgB: <i16>-1,
        sysDbgC: <i16>-1,
        sysDbgD: <i16>-1,
        sysLed: <i16>-1,
    }
}

export function em$configure(): void {
    if ($isbare()) return
    const brd = $board(BRD_DEFAULTS)
    const tag = $property('em.lang.BoardKind', '').split('://').pop() === 'NRF54L15_TAG'
    $using(BoardController)
    $using(Console)
    AlarmMgr.Rtc.$$dlg = Rtc
    AppBut.Edge.$$dlg = AppButEdge
    AppButEdge.Pin.$$dlg = AppButPin
    AppButEdge.pin_num.$$val = AppButPin.pin_num.$$val = brd.pins.appBut
    AppLed.Pin.$$dlg = AppLedPin
    AppLed.active_low.$$val = brd.activeLowLeds
    AppLedPin.pin_num.$$val = brd.pins.appLed
    AppOutPin.pin_num.$$val = brd.pins.appOut
    BoardController.Led.$$dlg = SysLed
    // BoardController.ready_delay_usecs.$$dlg = 1_000_000
    BusyWait.scalar.$$val = 26
    Common.BusyWait.$$dlg = BusyWait
    if (tag) {
        Common.ConsoleUart.$$dlg = ConsoleRtt
    } else {
        Common.ConsoleUart.$$dlg = ConsoleUart
        ConsoleUart.TxPin.$$dlg = AppOutPin
    }
    Common.GlobalInterrupts.$$dlg = GlobalInterrupts
    Common.Idle.$$dlg = Idle
    Common.Irq.$$dlg = IntrVec
    Common.Mcu.$$dlg = Mcu
    Common.Uptimer.$$dlg = Uptimer
    Common.UsCounter.$$dlg = UsCounter
    DbgA.pin_num.$$val = brd.pins.sysDbgA
    DbgB.pin_num.$$val = brd.pins.sysDbgB
    DbgC.pin_num.$$val = brd.pins.sysDbgC
    DbgD.pin_num.$$val = brd.pins.sysDbgD
    if (tag) Debug.DbgA.$$dlg = GpioN
    else Debug.DbgA.$$dlg = DbgA
    if (tag) Debug.DbgB.$$dlg = GpioN
    else Debug.DbgB.$$dlg = DbgB
    if (tag) Debug.DbgC.$$dlg = GpioN
    else Debug.DbgC.$$dlg = DbgC
    if (tag) Debug.DbgD.$$dlg = GpioN
    else Debug.DbgD.$$dlg = DbgD
    Poller.OneShot.$$dlg = OneShot
    SysLed.Pin.$$dlg = SysLedPin
    SysLed.active_low.$$val = brd.activeLowLeds
    SysLedPin.pin_num.$$val = brd.pins.sysLed
    Uptimer.Rtc.$$dlg = Rtc
    UsCounter.MHZ_P.$$val = 128
}
