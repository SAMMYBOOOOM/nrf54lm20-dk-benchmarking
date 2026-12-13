/*
 * SPDX-License-Identifier: Apache-2.0
 */

#include <stdio.h>
#include <zephyr/kernel.h>
#include <zephyr/device.h>
#include <zephyr/drivers/i2c.h>
#include <zephyr/drivers/sensor.h>

#define SLEEP_TIME_MS 10000

#define BME688_NODE DT_NODELABEL(bme688)

/* BME688 register for gas measurement control. */
#define BME688_REG_CTRL_GAS_1  0x71
#define BME688_RUN_GAS_MASK    0x10

static const struct device *bme688 = DEVICE_DT_GET(BME688_NODE);

static const struct i2c_dt_spec bme688_i2c = I2C_DT_SPEC_GET(BME688_NODE);

int main(void)
{
	int ret;
	struct sensor_value temperature;
	struct sensor_value humidity;
	struct sensor_value pressure;

	if (!device_is_ready(bme688)) {
		printf("BME688 device not ready\n");
		return 0;
	}

	/*
	 * Disable the gas measurement and therefore the heater.
	 * The Zephyr driver enables this bit during initialization.
	 */
	ret = i2c_reg_update_byte_dt( &bme688_i2c, BME688_REG_CTRL_GAS_1, BME688_RUN_GAS_MASK, 0);
	if (ret < 0) {
		printf("Could not disable gas heater: %d\n", ret);
		return 0;
	}
	printf("BME688 gas heater disabled\n");

	while (1) {
		ret = sensor_sample_fetch(bme688);
		if (ret < 0) {
			printf("BME688 measurement failed: %d\n", ret);
			return 0;
		}

		ret = sensor_channel_get( bme688, SENSOR_CHAN_AMBIENT_TEMP,	&temperature);
		if (ret < 0) { return 0; }

		ret = sensor_channel_get( bme688, SENSOR_CHAN_HUMIDITY,	&humidity);
		if (ret < 0) { return 0; }

		ret = sensor_channel_get( bme688, SENSOR_CHAN_PRESS, &pressure);
		if (ret < 0) { return 0; }

		printf("Temperature: %.2f °C\n", sensor_value_to_double(&temperature));
		printf("Humidity: %.2f %%\n", sensor_value_to_double(&humidity));
		printf("Pressure: %.2f hPa\n\n", sensor_value_to_double(&pressure) * 10.0);

		k_msleep(SLEEP_TIME_MS);
	}

	return 0;
}