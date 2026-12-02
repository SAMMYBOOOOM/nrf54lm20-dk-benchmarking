# nRF54LM20 DK Benchmarking: EM Script vs. C/C++

Memory and power benchmarking of common wearable-biosensor tasks on the Nordic **nRF54LM20 DK**, comparing **C/C++ (Zephyr / nRF Connect SDK)** against **EM Script**, a scripting language aimed at resource-constrained embedded systems that claims better memory and power management than C/C++.

Final project for COMP 554, Rice University.

## Motivation

Many research groups at Rice use Nordic development kits for wearable biomedical devices (for example, low-cost wearable glucose monitoring). Low power draw and small memory footprints matter for devices charged once a day. This project asks whether EM Script beats C/C++ on those two metrics for the tasks a wearable actually performs, and leaves behind a documented benchmarking method and a starter codebase for other groups.

## Benchmark Tasks

| Task                       | What it represents                                                        |
| -------------------------- | ------------------------------------------------------------------------- |
| Sensor reading             | Periodic, high-speed readout of a sensor over a serial bus                |
| Bluetooth LE communication | Sending data to a phone or other external device                          |
| Signal processing          | Moving-average filter and threshold detector for smoothing noisy readings |

EM Script is considered to outperform C/C++ if it reduces memory and/or power by a pre-defined margin (10%).

## Hardware

- Nordic nRF54LM20 DK (Arm Cortex-M33; linker reports 2036 KB flash, 511 KB RAM)
- nRF54L15 Tag (linker reports 1524 KB flash, 256 KB RAM), used for the sensor and BLE central applications
- Nordic Power Profiler Kit II (PPK2) for current measurement

## Software

- nRF Connect SDK v3.4.1 (Zephyr RTOS)
- VS Code with the nRF Connect extension
- nRF Connect Power Profiler app (PPK2 data logger)
- EM Script toolchain (see the EM Bites tutorials linked below)

## Repository Structure

> Adjust this section to match the actual folders in the repo.

```
nrf54lm20-dk-benchmarking/
├── c/                  # C/C++ / Zephyr applications
│   ├── hello_world/
│   ├── blinky/
│   ├── ...
├── emscript/           # EM Script implementations (in progress)
├── log/                # PPK2 captures (.ppk2) and build/memory logs
└── README.md
```

## C/C++ Applications

| Application     | Category                                      | Target       |
| --------------- | --------------------------------------------- | ------------ |
| Blinky          | LED toggle (language baseline)                | nRF54LM20 DK |
| Blinky PWM      | LED brightness via PWM                        | nRF54LM20 DK |
| Button          | GPIO input                                    | nRF54LM20 DK |
| Threads         | Multi-threaded Zephyr sample                  | nRF54LM20 DK |
| CoreMark        | CPU-bound benchmark                           | nRF54LM20 DK |
| System Off      | Low-power System OFF sleep                    | nRF54LM20 DK |
| Peripheral LBS  | BLE LED Button Service                        | nRF54LM20 DK |
| Peripheral UART | BLE Nordic UART Service                       | nRF54LM20 DK |
| RGB LED         | RGB LED control                               | nRF54L15 Tag |
| BME688 sensor   | Periodic environmental sensor read            | nRF54L15 Tag |
| Central UART    | BLE central connecting to the UART peripheral | nRF54L15 Tag |

## Building and Flashing (C/C++)

From the nRF Connect terminal (or any shell with the NCS environment set up):

```bash
cd c/<application>

# nRF54LM20 DK applications
west build -b nrf54lm20dk/nrf54lm20a/cpuapp --pristine
west flash
```

For the nRF54L15 Tag applications, replace the board target with the one for your tag build configuration: `west build -b <tag_board_target>`.

After a successful build, the linker prints a memory region summary (flash, RAM). The same data is available per symbol in the VS Code **Memory Report** view (RAM and ROM tabs).

## Measurement Method

- **Memory:** Static flash and RAM usage from the linker's region summary, cross-checked with the Memory Report. This measures link-time footprint, not peak runtime heap or stack use.
- **Power:** Current captured with the PPK2 over a window of about 31 to 42 s per application. Average current is the comparison metric, since window lengths differ between runs. Maximum current reflects short transients (LED, radio) and is not used for ranking.

## Results So Far (C/C++ Baseline)

### Memory footprint

| Application     | Flash (B) | Flash (%) | RAM (B) | RAM (%) | Target  |
| --------------- | --------- | --------- | ------- | ------- | ------- |
| Blinky          | 32,348    | 1.55      | 6,168   | 1.18    | LM20 DK |
| System Off      | 33,872    | 1.62      | 6,248   | 1.19    | LM20 DK |
| Peripheral UART | 192,484   | 9.23      | 37,368  | 7.14    | LM20 DK |
| Peripheral LBS  | 236,964   | 11.37     | 39,764  | 7.60    | LM20 DK |
| RGB LED         | 30,624    | 1.96      | 7,152   | 2.73    | Tag     |
| BME688 sensor   | 52,476    | 3.36      | 7,928   | 3.02    | Tag     |
| Central UART    | 240,892   | 15.44     | 39,572  | 15.10   | Tag     |

### Current draw (PPK2)

| Application     | Average   | Max      | Window (s) | Charge (mC) |
| --------------- | --------- | -------- | ---------- | ----------- |
| System Off      | 64.44 µA  | 86.17 mA | 36.06      | 2.32        |
| Blinky          | 339.61 µA | 9.00 mA  | 34.84      | 11.83       |
| Blinky PWM      | 1.12 mA   | 10.08 mA | 33.55      | 37.42       |
| Button          | 1.13 mA   | 2.36 mA  | 33.92      | 38.39       |
| Threads         | 1.13 mA   | 7.04 mA  | 31.69      | 35.80       |
| Peripheral UART | 1.14 mA   | 31.83 mA | 35.42      | 40.26       |
| Peripheral LBS  | 1.92 mA   | 11.31 mA | 41.96      | 80.59       |
| CoreMark        | 2.15 mA   | 3.83 mA  | 35.85      | 77.25       |

### Takeaways

- A minimal Zephyr build uses about 32 KB of flash and 6 KB of RAM before any application logic.
- The Bluetooth stack dominates footprint: flash grows about 6 to 7 times and RAM about 6 times over Blinky, and the choice of GATT service changes flash use by tens of KB.
- System OFF has the lowest average current (64.44 µA), about five times below Blinky. Its average includes a brief ~86 mA transient, so the true sleep floor is lower.
- System OFF costs little over Blinky: +1,524 B flash and +80 B RAM.
- Four different applications (Blinky PWM, Button, Threads, Peripheral UART) cluster at about 1.1 mA, which suggests a shared configuration-driven floor worth investigating before comparing languages.

### Limitations

- Single run per application; no variance reported.
- The nRF54LM20 DK and nRF54L15 Tag have different memory regions, so absolute sizes are compared within a target.
- Only Blinky, System Off, Peripheral LBS, and Peripheral UART have both memory and power measurements.
- The C sensor application reads a BME688 environmental sensor, not the accelerometer and gyroscope described in the original proposal.

## Project Status

| Layer                | What is compared                          | Status                        |
| -------------------- | ----------------------------------------- | ----------------------------- |
| 1. Toolchain / board | C/C++ Hello World, CoreMark               | Done                          |
| 2. Language baseline | C/C++ vs. EM Script (blink, loop)         | In progress                   |
| 3. Task level        | C/C++ vs. EM Script (sensor, BLE, filter) | C/C++ done, EM Script planned |

Stretch goal: clean up the benchmarking code into a small EM Script codebase and tutorial for sensor communication, BLE, and filtering, for reuse by Rice biomedical device projects.

## Authors

- Rhia Malhotra (rm237@rice.edu), Department of Electrical and Computer Engineering, Rice University
- YinHsuan Hsu (yh207@rice.edu), Department of Computer Science, Rice University

## References

- [EM Bites](https://www.openem.org/em-bites/) and the [emporium docs](https://github.com/emfoundation/emporium/blob/main/docs/ReadMore.md): EM Script on-ramp
- [Nordic nRF54LM20 DK documentation (Zephyr)](https://docs.zephyrproject.org/latest/boards/nordic/nrf54lm20dk/doc/index.html)
- [Nordic wearables overview](https://www.nordicsemi.com/Applications/Wearables)
