/*
 * SPDX-License-Identifier: Apache-2.0
 */

#include <stdint.h>
#include <stdio.h>

#include <zephyr/kernel.h>
#include <zephyr/device.h>
#include <zephyr/drivers/i2c.h>

#include "bme68x.h"

#define BME688_NODE DT_NODELABEL(bme688)

static const struct i2c_dt_spec bme688_i2c =
	I2C_DT_SPEC_GET(BME688_NODE);

static BME68X_INTF_RET_TYPE zephyr_i2c_read( uint8_t reg_addr, uint8_t *reg_data, uint32_t length, void *intf_ptr)
{
	const struct i2c_dt_spec *i2c = intf_ptr;
	int ret;

	ret = i2c_burst_read_dt( i2c, reg_addr, reg_data, length);
	if (ret < 0) {
		printf("I2C read failed: %d\n", ret);
		return -1;
	}

	return BME68X_INTF_RET_SUCCESS;
}

static BME68X_INTF_RET_TYPE zephyr_i2c_write( uint8_t reg_addr, const uint8_t *reg_data, uint32_t length, void *intf_ptr)
{
	const struct i2c_dt_spec *i2c = intf_ptr;
	int ret;

	ret = i2c_burst_write_dt(i2c, reg_addr, reg_data, length);
	if (ret < 0) {
		printf("I2C write failed: %d\n", ret);
		return -1;
	}

	return BME68X_INTF_RET_SUCCESS;
}

static void zephyr_delay_us(uint32_t period, void *intf_ptr)
{
	ARG_UNUSED(intf_ptr);
	k_usleep(period);
}

int main(void)
{
	struct bme68x_dev bme688 = {0};
	int8_t result;

	printf("\nBME688 Bosch Sensor API test\n");

	if (!device_is_ready(bme688_i2c.bus)) {
		printf("I2C controller is not ready\n");
		return 0;
	}

	printf("I2C controller ready\n");
	printf("BME688 I2C address: 0x%02X\n", bme688_i2c.addr);

	bme688.intf = BME68X_I2C_INTF;
	bme688.read = zephyr_i2c_read;
	bme688.write = zephyr_i2c_write;
	bme688.delay_us = zephyr_delay_us;
	bme688.intf_ptr = (void *)&bme688_i2c;
	bme688.amb_temp = 25;

	result = bme68x_init(&bme688);

	if (result != BME68X_OK) {
		printf("BME68x initialization failed: %d\n", result);
		return 0;
	}

	printf("BME68x initialization successful\n");
	printf("Chip ID:    0x%02X\n", (unsigned int)bme688.chip_id);
	printf("Variant ID: 0x%02X\n", (unsigned int)bme688.variant_id);

	struct bme68x_conf sensor_conf = { 0 };
	struct bme68x_heatr_conf heater_conf = { 0 };

	sensor_conf.filter = BME68X_FILTER_OFF;
	sensor_conf.odr = BME68X_ODR_NONE;
	sensor_conf.os_hum = BME68X_OS_1X;
	sensor_conf.os_pres = BME68X_OS_16X;
	sensor_conf.os_temp = BME68X_OS_2X;

	result = bme68x_set_conf(&sensor_conf, &bme688);

	if (result != BME68X_OK) {
		printf("BME68x configuration failed: %d\n", result);
		return 0;
	}

	heater_conf.enable = BME68X_ENABLE;
	heater_conf.heatr_temp = 320;
	heater_conf.heatr_dur = 197;

	result = bme68x_set_heatr_conf(BME68X_FORCED_MODE, &heater_conf, &bme688);

	if (result != BME68X_OK) {
		printf("BME688 heater configuration failed: %d\n", result);
		return 0;
	}

	printf("BME688 configuration successful\n");
	printf("Heater: 320 C for 197 ms\n\n");

	while (1) {
		struct bme68x_data sensor_data = { 0 };
		uint32_t measurement_delay_us;
		uint8_t number_of_fields = 0;

		result = bme68x_set_op_mode(BME68X_FORCED_MODE, &bme688);

		if (result != BME68X_OK) {
			printf("Could not start measurement: %d\n", result);
			k_sleep(K_SECONDS(10));
			continue;
		}

		measurement_delay_us = bme68x_get_meas_dur(BME68X_FORCED_MODE, &sensor_conf, &bme688);

		measurement_delay_us += (uint32_t)heater_conf.heatr_dur * 1000U;

		k_usleep(measurement_delay_us);

		result = bme68x_get_data(BME68X_FORCED_MODE, &sensor_data, &number_of_fields, &bme688);

		if ((result != BME68X_OK) || (number_of_fields == 0)) {
			printf("No valid measurement: result=%d, fields=%u\n", result, number_of_fields);

			k_sleep(K_SECONDS(10));
			continue;
		}

		printf("Temperature: %.2f C\n", (double)sensor_data.temperature);
		printf("Humidity:    %.2f %%\n", (double)sensor_data.humidity);
		printf("Pressure:    %.2f hPa\n", (double)sensor_data.pressure / 100.0);
		printf("Gas:         %.0f ohm\n", (double)sensor_data.gas_resistance);
		printf("Gas valid:   %s\n", (sensor_data.status & BME68X_GASM_VALID_MSK) ? "yes" : "no");
		printf("Heater stable: %s\n\n", (sensor_data.status & BME68X_HEAT_STAB_MSK) ? "yes" : "no");

		k_sleep(K_SECONDS(10));
	}

	return 0;
}