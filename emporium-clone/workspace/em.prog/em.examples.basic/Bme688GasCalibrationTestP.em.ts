import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

export function em$run() {

    if (!Bme688.init()) {
        printf`BME688 initialization FAILED\n`()
        return
    }

    printf`BME688 initialization SUCCESS\n`()

    while (true) {

        printf`\n--- BME688 gas calibration test ---\n`()

        if (Bme688.readGasCalibration()) {

            printf`Gas calibration read: SUCCESS\n`()

            Bme688.printGasCalibration()

            let variant = Bme688.getVariantId()

            if (variant == 0x01)
                printf`Gas sensor variant: HIGH\n`()
            else if (variant == 0x00)
                printf`Gas sensor variant: LOW\n`()
            else
                printf`Unknown gas sensor variant\n`()
        }
        else {
            printf`Gas calibration read: FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}