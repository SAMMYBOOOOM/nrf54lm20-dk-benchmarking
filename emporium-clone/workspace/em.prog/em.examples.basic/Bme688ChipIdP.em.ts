import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Twim21 from '@nordic.mcu.nrf54/Twim21.em'

export function em$run() {
    Twim21.init()

    while (true) {
        printf`\n--- I2C sensor test ---\n`()

        let bme = Twim21.readByte(0x76, 0xd0)
        if (bme < 0)
            printf`BME688: FAILED\n`()
        else
            printf`BME688 ID: 0x%x\n`(bme)

        let adxl = Twim21.readByte(0x1d, 0x00)
        if (adxl < 0)
            printf`ADXL367: FAILED\n`()
        else
            printf`ADXL367 ID: 0x%x\n`(adxl)

        Common.BusyWait.wait(2000000)
    }
}