/*
 * SPDX-License-Identifier: Apache-2.0
 */

#include <stdio.h>
#include <zephyr/kernel.h>
#include <zephyr/device.h>
#include <zephyr/drivers/sensor.h>

#define SAMPLE_PERIOD_MS 10000

#define BME688_NODE DT_NODELABEL(bme688)

static const struct device *bme688 = DEVICE_DT_GET(BME688_NODE);

int main(void)
{
	int ret;
	struct sensor_value temperature;
	struct sensor_value humidity;
	struct sensor_value pressure;
	struct sensor_value gas_resistance;

	if (!device_is_ready(bme688))
	{
		printf("BME688 device not ready\n");
		return 0;
	}

	int64_t next_sample_ms = k_uptime_get();

	while (1)
	{

		ret = sensor_sample_fetch(bme688);
		if (ret < 0)
		{
			printf("BME688 measurement failed: %d\n", ret);
			return 0;
		}

		ret = sensor_channel_get(bme688, SENSOR_CHAN_AMBIENT_TEMP, &temperature);
		if (ret < 0)
		{
			return 0;
		}

		ret = sensor_channel_get(bme688, SENSOR_CHAN_HUMIDITY, &humidity);
		if (ret < 0)
		{
			return 0;
		}

		ret = sensor_channel_get(bme688, SENSOR_CHAN_PRESS, &pressure);
		if (ret < 0)
		{
			return 0;
		}

		ret = sensor_channel_get(bme688, SENSOR_CHAN_GAS_RES, &gas_resistance);
		if (ret < 0)
		{
			return 0;
		}

		printf("Temperature: %.2f °C\n", sensor_value_to_double(&temperature));
		printf("Humidity: %.2f %%\n", sensor_value_to_double(&humidity));
		printf("Pressure: %.2f hPa\n", sensor_value_to_double(&pressure) * 10.0);
		printf("Gas resistance: %.0f ohm\n\n", sensor_value_to_double(&gas_resistance));

		next_sample_ms += SAMPLE_PERIOD_MS;
		k_sleep(K_TIMEOUT_ABS_MS(next_sample_ms));
	}

	return 0;
}