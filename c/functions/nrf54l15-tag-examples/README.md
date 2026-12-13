# Nordic nRF54L15 Tag Examples

Example applications for the Nordic Semiconductor nRF54L15 Tag using
Zephyr and the nRF Connect SDK.

## Projects

* `rgb_led`: Controls the onboard RGB LED.
* `battery_voltage`: Measures the CR2032 battery voltage using the ADC.
* `sensor_bme688`: Reads temperature, humidity, pressure and raw gas resistance
  using Zephyr's built-in BME680 driver.
* `sensor_bme688_no_gas`: Reads temperature, humidity and pressure with the
  BME688 gas measurement and heater disabled.
* `sensor_bme688_api`: Reads temperature, humidity, pressure and compensated
  gas resistance using the official Bosch BME68x Sensor API.

The `sensor_bme688_api` example operates the BME688 in forced mode. For each
measurement, the gas heater is configured for 320 °C with a duration of 197 ms.

This example uses the open-source Bosch BME68x Sensor API. It does not use the
proprietary Bosch BSEC library and does not calculate an IAQ value.

## Requirements

* Nordic Semiconductor nRF54L15 Tag
* nRF Connect SDK v3.4.0
* Board target: `nrf54l15tag/nrf54l15/cpuapp`

## Hardware

https://www.nordicsemi.com/Products/Development-hardware/nRF54L15-Tag

## Third-Party Software

The `sensor_bme688_api` project includes files from the Bosch BME68x Sensor API:

https://github.com/boschsensortec/BME68x_SensorAPI

These files are distributed under the BSD 3-Clause License. Their original
copyright notices and license terms are retained in the corresponding
`third_party` directory.

## License

The original example code in this repository is licensed under the Apache
License 2.0.

Third-party components remain subject to their respective licenses. The Bosch
BME68x Sensor API is licensed under the BSD 3-Clause License.
