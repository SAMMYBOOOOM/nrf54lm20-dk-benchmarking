import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

export function em$run() {

    printf`--- BME688 gas measurement test ---\n`()

    if (!Bme688.init()) {
        printf`BME688 initialization FAILED\n`()
        return
    }

    if (!Bme688.readHumidityCalibration()) {
        printf`Humidity calibration FAILED\n`()
        return
    }

    if (!Bme688.readPressureCalibration()) {
        printf`Pressure calibration FAILED\n`()
        return
    }

    if (!Bme688.readGasCalibration()) {
        printf`Gas calibration FAILED\n`()
        return
    }

    if (!Bme688.configureGas()) {
        printf`Gas configuration FAILED\n`()
        return
    }

    printf`Gas configuration SUCCESS\n\n`()

    while (true) {

        let success = Bme688.measureGas()

        printf`--- BME688 measurement ---\n`()

        printf`Raw gas ADC: %d\n`(
            Bme688.getRawGasResistance())

        printf`Gas range: %d\n`(
            Bme688.getGasRange())

        if (Bme688.isGasValid())
            printf`Gas valid: YES\n`()
        else
            printf`Gas valid: NO\n`()

        if (Bme688.isHeaterStable())
            printf`Heater stable: YES\n`()
        else
            printf`Heater stable: NO\n`()

        if (success) {

            printf`Temperature (0.01 C): %d\n`(
                Bme688.getTemperature())

            printf`Humidity (0.001 %%RH): %d\n`(
                Bme688.getHumidity())

            printf`Pressure (Pa): %d\n`(
                Bme688.getPressure())

            printf`Gas resistance (ohm): %d\n`(
                Bme688.getGasResistance())

            printf`Measurement SUCCESS\n\n`()

        } else {

            printf`Measurement FAILED\n\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}