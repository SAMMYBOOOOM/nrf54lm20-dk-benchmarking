/*
 * Radix-2 FFT benchmark for Zephyr (nRF54LM20B).
 *
 * - Single-precision complex FFT (in-place, iterative, decimation-in-time)
 * - Sizes 64 .. 4096 points
 * - Timed with the Cortex-M33 DWT cycle counter (exact CPU cycles)
 * - Each FFT is verified (a pure tone must land in the right bin)
 * - Only the FFT itself is timed; input generation is excluded
 */

#include <math.h>
#include <nrfx.h>
#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>

/* The cycle counter (DWT) only exists on the Cortex-M33 app core. If the
 * sysbuild also compiles this source for the RISC-V FLPR core, build a stub
 * instead of failing. */
#ifdef CONFIG_CPU_CORTEX_M
#include <cmsis_core.h>

#define MAX_N      4096
#define MIN_N      64
#define TARGET_RUN_POINTS (1u << 20)   /* ~points processed per size, sets iteration count */
#define TONE_BIN_DIV 8                 /* tone placed at N/8 */

#define PI_F 3.14159265358979323846f

static float re[MAX_N];
static float im[MAX_N];
static float tw_cos[MAX_N / 2];
static float tw_sin[MAX_N / 2];

/* ---- Cycle counter ---------------------------------------------------- */
static void cyccnt_init(void)
{
	CoreDebug->DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;
	DWT->CYCCNT = 0;
	DWT->CTRL |= DWT_CTRL_CYCCNTENA_Msk;
}

static inline uint32_t cycles(void)
{
	return DWT->CYCCNT;
}

/* ---- FFT --------------------------------------------------------------- */
static void twiddles_init(void)
{
	for (int k = 0; k < MAX_N / 2; k++) {
		float a = -2.0f * PI_F * (float)k / (float)MAX_N;
		tw_cos[k] = cosf(a);
		tw_sin[k] = sinf(a);
	}
}

static void fft(float *xr, float *xi, int n)
{
	/* Bit-reversal permutation */
	for (int i = 1, j = 0; i < n; i++) {
		int bit = n >> 1;
		for (; j & bit; bit >>= 1) {
			j ^= bit;
		}
		j ^= bit;
		if (i < j) {
			float t = xr[i]; xr[i] = xr[j]; xr[j] = t;
			t = xi[i]; xi[i] = xi[j]; xi[j] = t;
		}
	}

	/* Butterflies */
	for (int len = 2; len <= n; len <<= 1) {
		int half = len >> 1;
		int step = MAX_N / len;

		for (int i = 0; i < n; i += len) {
			for (int k = 0, t = 0; k < half; k++, t += step) {
				float wr = tw_cos[t];
				float wi = tw_sin[t];
				int a = i + k;
				int b = a + half;

				float tr = xr[b] * wr - xi[b] * wi;
				float ti = xr[b] * wi + xi[b] * wr;

				xr[b] = xr[a] - tr;
				xi[b] = xi[a] - ti;
				xr[a] += tr;
				xi[a] += ti;
			}
		}
	}
}

/* ---- Helpers ----------------------------------------------------------- */
static void load_input(int n)
{
	int bin = n / TONE_BIN_DIV;

	for (int i = 0; i < n; i++) {
		re[i] = cosf(2.0f * PI_F * (float)bin * (float)i / (float)n);
		im[i] = 0.0f;
	}
}

/* Returns the bin with the largest magnitude in the first half-spectrum */
static int peak_bin(int n)
{
	int best = 0;
	float best_mag = 0.0f;

	for (int i = 0; i < n / 2; i++) {
		float m = re[i] * re[i] + im[i] * im[i];
		if (m > best_mag) {
			best_mag = m;
			best = i;
		}
	}
	return best;
}

static int ilog2(int n)
{
	int l = 0;
	while (n >>= 1) {
		l++;
	}
	return l;
}

static void run_size(int n, uint32_t cpu_hz)
{
	uint32_t iters = TARGET_RUN_POINTS / (uint32_t)n;
	uint64_t total = 0;
	uint32_t min_c = UINT32_MAX;
	int expected = n / TONE_BIN_DIV;

	if (iters < 1) {
		iters = 1;
	}

	/* Warm-up + verification */
	load_input(n);
	fft(re, im, n);
	int peak = peak_bin(n);
	bool ok = (peak == expected);

	for (uint32_t it = 0; it < iters; it++) {
		load_input(n);

		unsigned int key = irq_lock();
		uint32_t t0 = cycles();
		fft(re, im, n);
		uint32_t dt = cycles() - t0;
		irq_unlock(key);

		total += dt;
		if (dt < min_c) {
			min_c = dt;
		}
	}

	uint32_t avg = (uint32_t)(total / iters);
	uint32_t us_x100 = (uint32_t)(((uint64_t)avg * 100000000ULL) / cpu_hz);
	uint32_t flops = 5u * (uint32_t)n * (uint32_t)ilog2(n);
	/* MFLOPS (x100) = flops * cpu_hz / avg / 1e6 * 100 */
	uint32_t mflops_x100 = (uint32_t)(((uint64_t)flops * cpu_hz / 10000ULL) / avg);

	printk("%5d | %7u | %7u | %6u.%02u | %5u.%02u | %s\n",
	       n, avg, min_c, us_x100 / 100, us_x100 % 100,
	       mflops_x100 / 100, mflops_x100 % 100,
	       ok ? "OK" : "FAIL");
}

int main(void)
{
	uint32_t cpu_hz = SystemCoreClock;

	cyccnt_init();
	twiddles_init();

	printk("\nFFT benchmark (float32 radix-2) on %s\n", CONFIG_BOARD_TARGET);
	printk("CPU freq: %u Hz\n\n", cpu_hz);
	printk("    N | avg cyc | min cyc |  avg us   |  MFLOPS | check\n");
	printk("------+---------+---------+-----------+---------+------\n");

	for (int n = MIN_N; n <= MAX_N; n <<= 1) {
		run_size(n, cpu_hz);
	}

	printk("\nDone. (MFLOPS uses the standard 5*N*log2(N) operation count)\n");
	return 0;
}

#else /* !CONFIG_CPU_CORTEX_M */

int main(void)
{
	printk("FFT benchmark only runs on the Cortex-M app core.\n");
	return 0;
}

#endif /* CONFIG_CPU_CORTEX_M */
