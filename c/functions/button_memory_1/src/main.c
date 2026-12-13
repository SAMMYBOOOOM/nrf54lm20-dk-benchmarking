
/*
 * Simon Memory Game for Zephyr RTOS
 *
 * Hardware:
 *   Button 0 -> LED 0
 *   Button 1 -> LED 1
 *   Button 2 -> LED 2
 *   Button 3 -> LED 3
 *
 * Controls:
 *   Button 0 starts the game.
 *   Buttons 0-3 repeat the displayed sequence.
 *
 * Design:
 *   - Main thread owns all game logic and console output.
 *   - GPIO callbacks only enqueue button events.
 *   - Button events are accepted only during designated phases.
 *   - Only one LED is allowed to illuminate at a time.
 */

#include <stdbool.h>
#include <stdint.h>

#include <zephyr/device.h>
#include <zephyr/drivers/gpio.h>
#include <zephyr/kernel.h>
#include <zephyr/sys/atomic.h>
#include <zephyr/sys/printk.h>
#include <zephyr/sys/util.h>

/* ============================================================
 * Configuration
 * ============================================================ */

#define NUM_BUTTONS 4
#define SEQ_MAX 64

#define FLASH_ON_MS 350
#define FLASH_OFF_MS 200
#define GAP_MS 600
#define DEBOUNCE_MS 50

#define INPUT_QUEUE_SIZE 16

/* ============================================================
 * Devicetree aliases
 * ============================================================ */

#define BTN0_NODE DT_ALIAS(sw0)
#define BTN1_NODE DT_ALIAS(sw1)
#define BTN2_NODE DT_ALIAS(sw2)
#define BTN3_NODE DT_ALIAS(sw3)

#define LED0_NODE DT_ALIAS(led0)
#define LED1_NODE DT_ALIAS(led1)
#define LED2_NODE DT_ALIAS(led2)
#define LED3_NODE DT_ALIAS(led3)

#if !DT_NODE_HAS_STATUS(BTN0_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(BTN1_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(BTN2_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(BTN3_NODE, okay)
#error "Missing button aliases sw0-sw3."
#endif

#if !DT_NODE_HAS_STATUS(LED0_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(LED1_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(LED2_NODE, okay) ||                                    \
    !DT_NODE_HAS_STATUS(LED3_NODE, okay)
#error "Missing LED aliases led0-led3."
#endif

static const struct gpio_dt_spec buttons[NUM_BUTTONS] = {
    GPIO_DT_SPEC_GET(BTN0_NODE, gpios),
    GPIO_DT_SPEC_GET(BTN1_NODE, gpios),
    GPIO_DT_SPEC_GET(BTN2_NODE, gpios),
    GPIO_DT_SPEC_GET(BTN3_NODE, gpios),
};

static const struct gpio_dt_spec leds[NUM_BUTTONS] = {
    GPIO_DT_SPEC_GET(LED0_NODE, gpios),
    GPIO_DT_SPEC_GET(LED1_NODE, gpios),
    GPIO_DT_SPEC_GET(LED2_NODE, gpios),
    GPIO_DT_SPEC_GET(LED3_NODE, gpios),
};

/* ============================================================
 * Button context
 * ============================================================ */

struct btn_ctx {
  struct gpio_callback cb;
  int id;
  int64_t last_press_ms;
};

static struct btn_ctx ctx[NUM_BUTTONS];

/* ============================================================
 * Input queue and game state
 * ============================================================ */

K_MSGQ_DEFINE(input_q, sizeof(int), INPUT_QUEUE_SIZE, sizeof(int));

/*
 * Input gate:
 *   0 = Ignore all button presses.
 *   1 = Accept button presses.
 */
static atomic_t accept_input = ATOMIC_INIT(0);

static uint8_t sequence[SEQ_MAX];
static int seq_len;

/* ============================================================
 * Random number generator
 * ============================================================ */

static uint32_t rng_state = 1u;

static uint32_t rng_next(void) {
  uint32_t x = rng_state;

  x ^= x << 13;
  x ^= x >> 17;
  x ^= x << 5;

  rng_state = x;

  return x;
}

/* ============================================================
 * LED control
 * ============================================================ */

/*
 * Always turn every LED off before activating another LED.
 */
static void leds_all_off(void) {
  for (int i = 0; i < NUM_BUTTONS; i++) {
    gpio_pin_set_dt(&leds[i], 0);
  }
}

/*
 * Illuminate exactly one LED.
 */
static void flash_led(int idx) {
  if (idx < 0 || idx >= NUM_BUTTONS) {
    return;
  }

  leds_all_off();

  gpio_pin_set_dt(&leds[idx], 1);

  k_sleep(K_MSEC(FLASH_ON_MS));

  gpio_pin_set_dt(&leds[idx], 0);

  k_sleep(K_MSEC(FLASH_OFF_MS));

  leds_all_off();
}

/*
 * Display the complete Simon sequence.
 */
static void show_sequence(void) {
  atomic_set(&accept_input, 0);

  leds_all_off();

  k_sleep(K_MSEC(GAP_MS));

  for (int i = 0; i < seq_len; i++) {
    flash_led(sequence[i]);
  }

  leds_all_off();
}

/*
 * Sequential error animation.
 * Never illuminate multiple LEDs simultaneously.
 */
static void error_blink(void) {
  atomic_set(&accept_input, 0);

  leds_all_off();

  for (int repeat = 0; repeat < 3; repeat++) {

    for (int i = 0; i < NUM_BUTTONS; i++) {

      leds_all_off();

      gpio_pin_set_dt(&leds[i], 1);

      k_sleep(K_MSEC(150));

      gpio_pin_set_dt(&leds[i], 0);

      k_sleep(K_MSEC(100));
    }
  }

  leds_all_off();
}

/* ============================================================
 * Input queue management
 * ============================================================ */

/*
 * Discard all pending button events.
 */
static void drain_inputs(void) {
  int id;

  while (k_msgq_get(&input_q, &id, K_NO_WAIT) == 0) {
    /* Discard stale events. */
  }
}

/*
 * Wait for button 0 to start or restart the game.
 */
static void wait_for_start(void) {
  int id;

  atomic_set(&accept_input, 0);

  drain_inputs();

  for (;;) {

    atomic_set(&accept_input, 1);

    if (k_msgq_get(&input_q, &id, K_FOREVER) != 0) {
      atomic_set(&accept_input, 0);
      continue;
    }

    atomic_set(&accept_input, 0);

    drain_inputs();

    if (id == 0) {
      return;
    }
  }
}

/*
 * Accept exactly one button press.
 *
 * Input is disabled immediately after receiving an event.
 */
static int wait_for_player_press(void) {
  int id = -1;

  drain_inputs();

  atomic_set(&accept_input, 1);

  if (k_msgq_get(&input_q, &id, K_FOREVER) != 0) {
    id = -1;
  }

  atomic_set(&accept_input, 0);

  /*
   * Discard any additional events generated during
   * the same input interval.
   */
  drain_inputs();

  return id;
}

/* ============================================================
 * GPIO interrupt callback
 * ============================================================ */

/*
 * ISR responsibilities:
 *   1. Check whether input is enabled.
 *   2. Debounce the button.
 *   3. Push the button ID into the queue.
 *
 * No LED control.
 * No game logic.
 * No printk().
 */
static void button_pressed(const struct device *dev, struct gpio_callback *cb,
                           uint32_t pins) {
  struct btn_ctx *c = CONTAINER_OF(cb, struct btn_ctx, cb);

  ARG_UNUSED(dev);
  ARG_UNUSED(pins);

  if (!atomic_get(&accept_input)) {
    return;
  }

  int64_t now = k_uptime_get();

  if ((now - c->last_press_ms) < DEBOUNCE_MS) {
    return;
  }

  c->last_press_ms = now;

  int id = c->id;

  (void)k_msgq_put(&input_q, &id, K_NO_WAIT);
}

/* ============================================================
 * Hardware initialization
 * ============================================================ */

static int hw_init(void) {
  int ret;

  atomic_set(&accept_input, 0);

  for (int i = 0; i < NUM_BUTTONS; i++) {

    if (!gpio_is_ready_dt(&leds[i])) {
      printk("LED %d GPIO port not ready\n", i);
      return -1;
    }

    if (!gpio_is_ready_dt(&buttons[i])) {
      printk("Button %d GPIO port not ready\n", i);
      return -1;
    }

    /* Configure LED. */
    ret = gpio_pin_configure_dt(&leds[i], GPIO_OUTPUT_INACTIVE);

    if (ret < 0) {
      printk("LED %d configuration failed: %d\n", i, ret);
      return ret;
    }

    /* Configure button. */
    ret = gpio_pin_configure_dt(&buttons[i], GPIO_INPUT);

    if (ret < 0) {
      printk("Button %d configuration failed: %d\n", i, ret);
      return ret;
    }

    /* Initialize button context. */
    ctx[i].id = i;
    ctx[i].last_press_ms = -DEBOUNCE_MS;

    gpio_init_callback(&ctx[i].cb, button_pressed, BIT(buttons[i].pin));

    ret = gpio_add_callback(buttons[i].port, &ctx[i].cb);

    if (ret < 0) {
      printk("Button %d callback failed: %d\n", i, ret);
      return ret;
    }

    /* Enable interrupt on button press. */
    ret = gpio_pin_interrupt_configure_dt(&buttons[i], GPIO_INT_EDGE_TO_ACTIVE);

    if (ret < 0) {
      printk("Button %d interrupt failed: %d\n", i, ret);
      return ret;
    }
  }

  leds_all_off();

  return 0;
}

/* ============================================================
 * Main game
 * ============================================================ */

int main(void) {
  int ret = hw_init();

  if (ret != 0) {
    printk("Hardware initialization failed: %d\n", ret);
    return ret;
  }

  /* Initialize random seed. */
  rng_state =
      (uint32_t)k_cycle_get_32() ^ (uint32_t)k_uptime_get_32() ^ 0x9E3779B9u;

  if (rng_state == 0u) {
    rng_state = 1u;
  }

  leds_all_off();

  printk("\n");
  printk("================================\n");
  printk("       SIMON MEMORY GAME\n");
  printk("================================\n");
  printk("Button 0 -> LED 0\n");
  printk("Button 1 -> LED 1\n");
  printk("Button 2 -> LED 2\n");
  printk("Button 3 -> LED 3\n");
  printk("--------------------------------\n");
  printk("Press button 0 to start.\n");

  for (;;) {

    /* ================================================
     * Wait for game start
     * ================================================ */

    wait_for_start();

    atomic_set(&accept_input, 0);

    leds_all_off();

    drain_inputs();

    seq_len = 0;

    int score = 0;
    bool game_over = false;

    printk("\n");
    printk("========== NEW GAME ==========\n");

    /* ================================================
     * Game levels
     * ================================================ */

    while (!game_over) {

      if (seq_len >= SEQ_MAX) {
        printk("Maximum sequence reached!\n");
        score = seq_len;
        break;
      }

      /* Add one random button to the sequence. */
      sequence[seq_len] = (uint8_t)(rng_next() % NUM_BUTTONS);

      seq_len++;

      printk("\n");
      printk("Level %d - WATCH (%d steps)\n", seq_len, seq_len);

      /* ============================================
       * Phase 1: Display sequence
       * ============================================ */

      atomic_set(&accept_input, 0);

      drain_inputs();

      show_sequence();

      /* ============================================
       * Phase 2: Accept player input
       * ============================================ */

      leds_all_off();

      drain_inputs();

      printk("Level %d - YOUR TURN!\n", seq_len);

      for (int i = 0; i < seq_len; i++) {

        /*
         * Wait for exactly one button press.
         */
        int pressed = wait_for_player_press();

        if (pressed < 0 || pressed >= NUM_BUTTONS) {
          printk("Invalid button input.\n");
          game_over = true;
          break;
        }

        printk("Input %d/%d: Button %d\n", i + 1, seq_len, pressed);

        /* Check whether the input is correct. */
        if (pressed != sequence[i]) {

          printk("WRONG! Expected button %d, "
                 "but received button %d.\n",
                 sequence[i], pressed);

          game_over = true;
          break;
        }

        /* Confirm the correct button using its LED. */
        flash_led(pressed);

        leds_all_off();
      }

      /* ============================================
       * Phase 3: Level complete
       * ============================================ */

      if (!game_over) {

        score = seq_len;

        atomic_set(&accept_input, 0);

        leds_all_off();

        printk("Level %d COMPLETE!\n", seq_len);

        k_sleep(K_MSEC(GAP_MS));
      }
    }

    /* ================================================
     * Game over
     * ================================================ */

    atomic_set(&accept_input, 0);

    drain_inputs();

    leds_all_off();

    printk("\n");
    printk("================================\n");
    printk("       GAME OVER\n");
    printk("       FINAL SCORE: %d\n", score);
    printk("================================\n");

    error_blink();

    drain_inputs();

    printk("\nPress button 0 to start a new game.\n");
  }

  return 0;
}