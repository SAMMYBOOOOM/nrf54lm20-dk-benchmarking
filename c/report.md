\# C/C++ Implementation Results on the nRF54LM20 and nRF54L15 Tag



Rhia Malhotra and YinHsuan Hsu, Rice University



\## Overview



This section reports the C/C++ side of our EM Script benchmarking study. All applications are built with Zephyr in the nRF Connect SDK v3.4.1. We measured two quantities: static memory footprint, taken from the linker’s region summary and cross-checked in the VS Code Memory Report, and current draw, captured with the Nordic Power Profiler. These results form the C/C++ baseline (Layer 3 of Table II in the proposal) against which the EM Script implementations will be compared.



\## Applications and Test Setup



We built nine C applications spanning the three task categories in the proposal: peripheral control, sensor reading, and Bluetooth communication.



|                 |                                               |              |

| --------------- | --------------------------------------------- | ------------ |

| Application     | Category                                      | Target       |

| Blinky          | LED toggle (language baseline)                | nRF54LM20 DK |

| Blinky PWM      | LED brightness via PWM                        | nRF54LM20 DK |

| Button          | GPIO input                                    | nRF54LM20 DK |

| Threads         | Multi-threaded Zephyr sample                  | nRF54LM20 DK |

| CoreMark        | CPU-bound benchmark                           | nRF54LM20 DK |

| Peripheral LBS  | BLE LED Button Service                        | nRF54LM20 DK |

| Peripheral UART | BLE Nordic UART Service                       | nRF54LM20 DK |

| RGB LED         | RGB LED control                               | nRF54L15 Tag |

| BME688 sensor   | Periodic environmental sensor read            | nRF54L15 Tag |

| Central UART    | BLE central connecting to the UART peripheral | nRF54L15 Tag |



The linker reports a 2036 KB flash and 511 KB RAM region for the nRF54LM20 DK builds, and 1524 KB flash and 256 KB RAM for the nRF54L15 Tag builds. Because the two targets differ, absolute sizes are compared within a target wherever possible.



\## Memory Footprint



|                 |           |           |         |         |         |

| --------------- | --------- | --------- | ------- | ------- | ------- |

| Application     | Flash (B) | Flash (%) | RAM (B) | RAM (%) | Target  |

| Blinky          | 32,348    | 1.55      | 6,168   | 1.18    | LM20 DK |

| Peripheral UART | 192,484   | 9.23      | 37,368  | 7.14    | LM20 DK |

| Peripheral LBS  | 236,964   | 11.37     | 39,764  | 7.60    | LM20 DK |

| RGB LED         | 30,624    | 1.96      | 7,152   | 2.73    | Tag     |

| BME688 sensor   | 52,476    | 3.36      | 7,928   | 3.02    | Tag     |

| Central UART    | 240,892   | 15.44     | 39,572  | 15.10   | Tag     |



Three patterns stand out.



\*\*The Bluetooth stack dominates footprint.\*\* Relative to Blinky, Peripheral UART adds about 160 KB of flash and 31 KB of RAM, and Peripheral LBS adds about 205 KB of flash and 34 KB of RAM. Every BLE application uses 7 to 15 percent of the device’s RAM, versus 1 to 3 percent for non-BLE applications. Peripheral LBS is about 44 KB larger in flash than Peripheral UART, so the choice of GATT service materially affects size. The Central UART build on the tag is the largest overall at 240,892 B of flash.



\*\*Sensor support is comparatively cheap.\*\* On the tag, the BME688 application uses about 21.9 KB more flash and 0.8 KB more RAM than the RGB LED application, which is the cost of the sensor driver and its bus support.



\*\*Application code is a small share of a minimal build.\*\* In the Blinky memory report (Figs. 1 and 2), the total is 6.03 kB of RAM and 31.69 kB of ROM. The project’s own source accounts for only 3.40 kB (10.73%) of ROM. The remainder is Zephyr, the nrfx HAL, and the C library; printf support alone, including `\_\_l\_vfprintf`, is over 1 kB. In RAM, the nrfx GRTC control block (144 B) is the largest single entry visible in the report. This matters for the comparison: much of the footprint is runtime and library overhead, not user logic, so any language-level difference will be diluted unless the EM Script build removes that overhead.



\## Power Consumption



Current was captured in the Power Profiler over a measurement window for each application.



|                 |           |          |            |             |

| --------------- | --------- | -------- | ---------- | ----------- |

| Application     | Average   | Max      | Window (s) | Charge (mC) |

| Blinky          | 339.61 µA | 9.00 mA  | 34.84      | 11.83       |

| Blinky PWM      | 1.12 mA   | 10.08 mA | 33.55      | 37.42       |

| Button          | 1.13 mA   | 2.36 mA  | 33.92      | 38.39       |

| Threads         | 1.13 mA   | 7.04 mA  | 31.69      | 35.80       |

| Peripheral UART | 1.14 mA   | 31.83 mA | 35.42      | 40.26       |

| Peripheral LBS  | 1.92 mA   | 11.31 mA | 41.96      | 80.59       |

| CoreMark        | 2.15 mA   | 3.83 mA  | 35.85      | 77.25       |



Window lengths differ by up to about 10 s, so total charge is not directly comparable between runs. Average current is the fairer metric, and charge is consistent with it (average current multiplied by window length reproduces each reported charge to within about 0.5%).



Blinky draws the least, at roughly 340 µA on average. Four otherwise different applications (Blinky PWM, Button, Threads, Peripheral UART) cluster tightly at 1.12 to 1.14 mA. That clustering suggests a shared floor set by configuration, such as clock or power settings, console or logging, or idle behavior, rather than by what each application does. This is worth isolating before attributing any difference to language or runtime. CoreMark, which keeps the CPU fully busy, draws the highest average at 2.15 mA, giving a reference for active-CPU consumption. Peripheral LBS averages 1.92 mA, higher than the other BLE application, Peripheral UART.



Maximum current is dominated by short transients (LED drive, radio activity, peripherals) and depends on sampling, so we do not use it for ranking. The 31.83 mA peak in Peripheral UART in particular should be treated as a transient and not investigated further here.



\## Discussion



The C results answer two baseline questions. First, a minimal Zephyr application on this platform occupies about 32 KB of flash and 6 KB of RAM, so there is substantial fixed overhead before any application logic. Second, enabling Bluetooth multiplies flash use by about 6 to 7 times and RAM use by about 6 times, which makes the BLE comparison the most likely place for a language or runtime difference to be visible. Power results show that average current is sensitive to configuration as much as to application type, which constrains how carefully the EM Script builds must be matched.



The proposal defines success as EM Script reducing memory or power by a pre-defined margin of 10 percent. Applied to the C Blinky baseline, EM Script would need to reach at most 29,113 B of flash, 5,551 B of RAM, or 306 µA average current.



\## Limitations



\- Results come from a single run per application; no repeat runs or variance are reported.

\- The two hardware targets have different memory regions and are not directly comparable in absolute terms.

\- Measurement windows differ in length, and the shared 1.1 mA floor has not been traced to a specific cause.

\- Memory figures are static (flash and RAM at link time); we did not measure peak runtime heap or stack use.

\- Blinky PWM, Button, Threads, and CoreMark have power measurements only, and RGB LED, BME688, and Central UART have memory figures only. Complete pairs exist for Blinky, Peripheral LBS, and Peripheral UART.

\- The C sensor application reads a BME688 environmental sensor, whereas the proposal described accelerometer and gyroscope readings from the tag.



\## Conclusion



We built and characterized a set of C/C++ applications on Zephyr covering peripheral control, sensor reading, and Bluetooth, recording flash, RAM, and current draw for each. The data show a fixed overhead of about 32 KB flash and 6 KB RAM for a minimal build, a large and service-dependent cost for the Bluetooth stack, and a low-power baseline of about 340 µA for Blinky. These numbers, together with the measurement method described here, provide the reference for the EM Script comparison and for the stretch-goal codebase for Rice biomedical wearable projects.

