import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Twim21 from '@nordic.mcu.nrf54/Twim21.em'

export function em$run() {
    Twim21.init()

    while (true) {
        printf`\n--- BME688 write test ---\n`()

        let before = Twim21.readByte(0x76, 0xd0)

        if (before < 0)
            printf`Initial chip ID read FAILED\n`()
        else
            printf`Chip ID before reset: 0x%x\n`(before)

        let ok = Twim21.writeByte(0x76, 0xe0, 0xb6)

        if (ok)
            printf`Software reset write: SUCCESS\n`()
        else
            printf`Software reset write: FAILED\n`()

        Common.BusyWait.wait(100000)

        let after = Twim21.readByte(0x76, 0xd0)

        if (after < 0)
            printf`Post-reset chip ID read FAILED\n`()
        else
            printf`Chip ID after reset: 0x%x\n`(after)

        Common.BusyWait.wait(2000000)
    }
}