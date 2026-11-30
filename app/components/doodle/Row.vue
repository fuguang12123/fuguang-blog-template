<!-- The little doodle strip above the footer. -->
<template>
  <svg class="ddi doodle-row" viewBox="0 0 600 60" aria-hidden="true">
    <path d="M30 10 L35 24 L50 25 L38 34 L42 49 L30 40 L18 49 L22 34 L10 25 L25 24 Z" />
    <path d="M70 32 q 12 -16 25 0 t 25 0 t 25 0 t 25 0" />
    <path d="M205 22 L245 22 L240 52 L210 52 Z" />
    <path d="M245 28 C 258 28, 258 44, 243 44" />
    <path d="M215 16 C 210 10, 220 6, 215 0" />
    <path d="M228 16 C 223 10, 233 6, 228 0" />
    <path class="pa" d="M300 50 C 270 30, 280 10, 300 22 C 320 10, 330 30, 300 50 Z" />
    <path d="M380 30 C 380 20, 365 20, 365 30 C 365 42, 390 42, 390 28 C 390 12, 360 12, 358 30" />
    <path class="pb" d="M420 32 q 12 -16 25 0 t 25 0 t 25 0 t 25 0" />
    <path d="M560 10 L565 24 L580 25 L568 34 L572 49 L560 40 L548 49 L552 34 L540 25 L555 24 Z" />
  </svg>
</template>

<style scoped>
.doodle-row { display: block; width: 100%; max-width: 640px; height: 60px; margin: 60px auto 0; }
.doodle-row .pa { stroke: var(--doodleAcc); }
.doodle-row .pb { stroke: var(--doodleB); }
</style>
