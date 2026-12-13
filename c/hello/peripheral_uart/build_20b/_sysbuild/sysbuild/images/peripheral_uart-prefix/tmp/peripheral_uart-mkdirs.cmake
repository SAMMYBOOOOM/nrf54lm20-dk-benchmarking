# Distributed under the OSI-approved BSD 3-Clause License.  See accompanying
# file LICENSE.rst or https://cmake.org/licensing for details.

cmake_minimum_required(VERSION ${CMAKE_VERSION}) # this file comes with cmake

# If CMAKE_DISABLE_SOURCE_CHANGES is set to true and the source directory is an
# existing directory in our source tree, calling file(MAKE_DIRECTORY) on it
# would cause a fatal error, even though it would be a no-op.
if(NOT EXISTS "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart")
  file(MAKE_DIRECTORY "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart")
endif()
file(MAKE_DIRECTORY
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/peripheral_uart"
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix"
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/tmp"
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/src/peripheral_uart-stamp"
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/src"
  "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/src/peripheral_uart-stamp"
)

set(configSubDirs )
foreach(subDir IN LISTS configSubDirs)
    file(MAKE_DIRECTORY "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/src/peripheral_uart-stamp/${subDir}")
endforeach()
if(cfgdir)
  file(MAKE_DIRECTORY "D:/School/Code/Rice/COMP_554/nrf54lm20-dk-benchmarking/c/hello/peripheral_uart/build_20b/_sysbuild/sysbuild/images/peripheral_uart-prefix/src/peripheral_uart-stamp${cfgdir}") # cfgdir has leading slash
endif()
