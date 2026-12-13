/*
 * SPDX-License-Identifier: Apache-2.0
 */

#include <stdio.h>
#include <zephyr/kernel.h>
#include <zephyr/drivers/gpio.h>

#define SLEEP_TIME_MS 1000

#define LED_BLUE_NODE  DT_NODELABEL(led1_blue)
#define LED_RED_NODE   DT_NODELABEL(led1_red)
#define LED_GREEN_NODE DT_NODELABEL(led1_green)

static const struct gpio_dt_spec led_blue = GPIO_DT_SPEC_GET(LED_BLUE_NODE, gpios);

static const struct gpio_dt_spec led_red = GPIO_DT_SPEC_GET(LED_RED_NODE, gpios);

static const struct gpio_dt_spec led_green = GPIO_DT_SPEC_GET(LED_GREEN_NODE, gpios);

enum led_state {
	STATE_RED,
	STATE_GREEN,
	STATE_BLUE,
	STATE_ALL
};


int main(void)
{
	int ret;
	enum led_state state = STATE_RED;

	if (!gpio_is_ready_dt(&led_red) ||  !gpio_is_ready_dt(&led_green) || !gpio_is_ready_dt(&led_blue)) {
		printf("LED GPIO device not ready\n");
		return 0;
	}

	ret = gpio_pin_configure_dt(&led_red, GPIO_OUTPUT_INACTIVE);
	if (ret < 0) { return 0; }

	ret = gpio_pin_configure_dt(&led_green, GPIO_OUTPUT_INACTIVE);
	if (ret < 0) { return 0; }

	ret = gpio_pin_configure_dt(&led_blue, GPIO_OUTPUT_INACTIVE);
	if (ret < 0) { return 0; }

	while (1) {
		

		switch (state) {
			case STATE_RED:
				ret = gpio_pin_set_dt(&led_red, 1);
				if (ret < 0) { return ret;	}

				ret = gpio_pin_set_dt(&led_green, 0);
				if (ret < 0) { return ret; }

				ret = gpio_pin_set_dt(&led_blue, 0);
				if (ret < 0) { return ret; }

				printf("State: RED\n");
				state = STATE_GREEN;
				break;

			case STATE_GREEN:
				ret = gpio_pin_set_dt(&led_red, 0);
				if (ret < 0) { return ret;	}

				ret = gpio_pin_set_dt(&led_green, 1);
				if (ret < 0) { return ret; }

				ret = gpio_pin_set_dt(&led_blue, 0);
				if (ret < 0) { return ret; }

				printf("State: GREEN\n");
				state = STATE_BLUE;
				break;

			case STATE_BLUE:
				ret = gpio_pin_set_dt(&led_red, 0);
				if (ret < 0) { return ret;	}

				ret = gpio_pin_set_dt(&led_green, 0);
				if (ret < 0) { return ret; }

				ret = gpio_pin_set_dt(&led_blue, 1);
				if (ret < 0) { return ret; }

				printf("State: BLUE\n");
				state = STATE_ALL;
				break;

			case STATE_ALL:
				ret = gpio_pin_set_dt(&led_red, 1);
				if (ret < 0) { return ret;	}

				ret = gpio_pin_set_dt(&led_green, 1);
				if (ret < 0) { return ret; }

				ret = gpio_pin_set_dt(&led_blue, 1);
				if (ret < 0) { return ret; }

				printf("State: ALL\n");
				state = STATE_RED;
				break;
		}
		k_msleep(SLEEP_TIME_MS);
	}

	return 0;
}