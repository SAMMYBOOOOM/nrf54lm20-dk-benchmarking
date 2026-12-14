# BME688 Zephyr Driver Correction

## Target hardware and software

- Board: Nordic nRF54L15 Tag
- Sensor: Bosch BME688
- nRF Connect SDK: v3.4.2
- Zephyr: v4.4.2

## Purpose

The original Zephyr BME680 driver uses the LOW gas
resistance variant. The BME688 on the tested nRF54L15
Tag uses the HIGH gas resistance variant.

The original implementation produced a constant gas
resistance reading of 12946860 ohms during testing.

## Driver modifications

- Automatic gas variant detection using register 0xF0.
- Retained support for the LOW gas resistance variant.
- Added support for the HIGH gas resistance variant.
- Variant-dependent gas measurement enable configuration.
- Variant-dependent gas ADC register selection.
- HIGH variant integer gas resistance compensation.
- Gas-valid and heater-stable flag validation.
- Measurement completion status validation.
- Extended conversion polling limit from 250 to 500.

The existing Zephyr sensor API, oversampling settings,
heater configuration, and application interface are retained.

## Installation

Back up the original SDK driver files located at:

zephyr/drivers/sensor/bosch/bme680/

Replace bme680.c and bme680.h with the versions in this
directory. Kconfig and the remaining driver files are
unchanged.

Perform a pristine build of the sensor_bme688 application.

These files are not automatically integrated into the
Zephyr build. Manual installation is required.

## Sensor configuration

- Temperature oversampling: 2x
- Pressure oversampling: 16x
- Humidity oversampling: 1x
- IIR filter: disabled
- Heater temperature: 320 degrees Celsius
- Requested heater duration: 197 ms
- Measurement mode: forced
- Inter-sample sleep: 10000 ms
- Output interface: SEGGER RTT

## Validation

The corrected driver was tested on the physical
nRF54L15 Tag.

Temperature, humidity, pressure, and gas resistance
measurements were successfully acquired.

A breath test confirmed increased humidity and a
responsive gas resistance measurement followed by
recovery toward baseline.

The final build removes temporary diagnostic printing.

## Reported firmware memory usage

| Implementation | Flash (bytes) | RAM (bytes) |
|---|---:|---:|
| Original Zephyr | 52396 | 7784 |
| Corrected Zephyr | 52556 | 7784 |

Memory figures are linker-reported values.

Final clean firmware hardware verification, precise
sampling interval verification, and power benchmarking
remain pending.
EOFDEST=c/functions/nrf54l15-tag-examples/sensor_bme688/driver_patch

cat > "$DEST/README.md" <<'EOF'
# BME688 Zephyr Driver Correction

## Target hardware and software

- Board: Nordic nRF54L15 Tag
- Sensor: Bosch BME688
- nRF Connect SDK: v3.4.2
- Zephyr: v4.4.2

## Purpose

The original Zephyr BME680 driver uses the LOW gas
resistance variant. The BME688 on the tested nRF54L15
Tag uses the HIGH gas resistance variant.

The original implementation produced a constant gas
resistance reading of 12946860 ohms during testing.

## Driver modifications

- Automatic gas variant detection using register 0xF0.
- Retained support for the LOW gas resistance variant.
- Added support for the HIGH gas resistance variant.
- Variant-dependent gas measurement enable configuration.
- Variant-dependent gas ADC register selection.
- HIGH variant integer gas resistance compensation.
- Gas-valid and heater-stable flag validation.
- Measurement completion status validation.
- Extended conversion polling limit from 250 to 500.

The existing Zephyr sensor API, oversampling settings,
heater configuration, and application interface are retained.

## Installation

Back up the original SDK driver files located at:

zephyr/drivers/sensor/bosch/bme680/

Replace bme680.c and bme680.h with the versions in this
directory. Kconfig and the remaining driver files are
unchanged.

Perform a pristine build of the sensor_bme688 application.

These files are not automatically integrated into the
Zephyr build. Manual installation is required.

## Sensor configuration

- Temperature oversampling: 2x
- Pressure oversampling: 16x
- Humidity oversampling: 1x
- IIR filter: disabled
- Heater temperature: 320 degrees Celsius
- Requested heater duration: 197 ms
- Measurement mode: forced
- Inter-sample sleep: 10000 ms
- Output interface: SEGGER RTT

## Validation

The corrected driver was tested on the physical
nRF54L15 Tag.

Temperature, humidity, pressure, and gas resistance
measurements were successfully acquired.

A breath test confirmed increased humidity and a
responsive gas resistance measurement followed by
recovery toward baseline.

The final build removes temporary diagnostic printing.

## Reported firmware memory usage

| Implementation | Flash (bytes) | RAM (bytes) |
|---|---:|---:|
| Original Zephyr | 52396 | 7784 |
| Corrected Zephyr | 52556 | 7784 |

Memory figures are linker-reported values.

Final clean firmware hardware verification, precise
sampling interval verification, and power benchmarking
remain pending.
