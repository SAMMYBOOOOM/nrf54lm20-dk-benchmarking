import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Twim21 from '@nordic.mcu.nrf54/Twim21.em'

export function em$run() {
    Twim21.init()

    while (true) {
        printf`\n--- BME688 burst read test ---\n`()

        let id = Twim21.readByte(0x76, 0xd0)
        printf`Chip ID: 0x%x\n`(id)

        // Read 8 consecutive calibration bytes.
        let ok = Twim21.readBytes(0x76, 0x8a, 8)

        if (ok) {
            printf`Burst read: SUCCESS\n`()

            let matched: bool_t = true

            // Compare burst data against individual reads.
            for (const i of $range(8)) {
                let reg: u8 = e$`(uint8_t)(0x8a + i)`
                let index: u8 = e$`(uint8_t)i`

                let burst = Twim21.getByte(index)
                let single = Twim21.readByte(0x76, reg)

                printf`Register 0x%x: burst=0x%x, single=0x%x\n`(
                    reg, burst, single
                )

                if (burst != single || single < 0) {
                    matched = false
                }
            }

            if (matched)
                printf`Comparison: PASS\n`()
            else
                printf`Comparison: FAIL\n`()
        }
        else {
            printf`Burst read: FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}