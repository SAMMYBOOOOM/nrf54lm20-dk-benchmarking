import '@$$emscript'
export const $U = $declare('MODULE')
import * as Common from '@em.mcu/Common.em'
export function em$run() {
    while (true) {
        printf`Hello from nRF54L15 Tag!\n`()
        Common.BusyWait.wait(1000000)
    }
}
