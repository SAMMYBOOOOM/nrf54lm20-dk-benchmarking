/*
 * SPDX-License-Identifier: Apache-2.0
 */

#include <stdio.h>
#include <zephyr/kernel.h>
#include <zephyr/drivers/adc.h>

#define ADC_CHANNEL_NODE DT_PATH(zephyr_user)
#define ADC_MEASUREMENT_INTERVAL K_SECONDS(5)

static const struct adc_dt_spec adc_channel =
	ADC_DT_SPEC_GET(ADC_CHANNEL_NODE);

int main(void)
{
	int ret;
	int16_t raw_value;
	int32_t voltage_mv;

	struct adc_sequence sequence = {
		.buffer = &raw_value,
		.buffer_size = sizeof(raw_value),
	};

	if (!adc_is_ready_dt(&adc_channel)) {
		printf("ADC device not ready\n");
		return 0;
	}

	ret = adc_channel_setup_dt(&adc_channel);
	if (ret < 0) {
		printf("ADC channel setup failed: %d\n", ret);
		return 0;
	}

	ret = adc_sequence_init_dt(&adc_channel, &sequence);
	if (ret < 0) {
		printf("ADC sequence setup failed: %d\n", ret);
		return 0;
	}

	while (true) {
		ret = adc_read_dt(&adc_channel, &sequence);
		if (ret < 0) {
			printf("ADC read failed: %d\n", ret);
		} else {
			voltage_mv = raw_value;

			ret = adc_raw_to_millivolts_dt(&adc_channel, &voltage_mv);
			if (ret < 0) {
				printf("ADC conversion failed: %d\n", ret);
			} else {
				printf("Raw ADC value: %d\n", raw_value);
				printf("Battery voltage: %d mV\n", voltage_mv);
			}
		}

		k_sleep(ADC_MEASUREMENT_INTERVAL);
	}
}
