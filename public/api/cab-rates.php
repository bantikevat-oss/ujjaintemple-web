<?php
/**
 * Server copy of the cab rate card. MUST match src/data/rates.ts — scripts/check-rates.mjs
 * fails the build if the two disagree. Included by booking-order.php; never served directly
 * (.htaccess denies it).
 * null = not sold at a fixed price (quoted on call), so it cannot be booked online.
 */
return [
  'omkareshwar-round'  => ['dzire' => 3600, 'ertiga' => 4000, 'innova' => 6000],
  'omkareshwar-oneway' => ['dzire' => 3600, 'ertiga' => 4000, 'innova' => 6000],
  'ujjain-local'       => ['dzire' => 2000, 'ertiga' => 2500, 'innova' => 4500],
  'ujjain-fullday'     => ['dzire' => 2800, 'ertiga' => 3300, 'innova' => 4500],
  'indore-airport'     => ['dzire' => 1700, 'ertiga' => 2000, 'innova' => 3000],
];
