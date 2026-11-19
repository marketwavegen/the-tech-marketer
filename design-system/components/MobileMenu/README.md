The mobile header and its full-screen menu drawer, for screens under 960px.

- The bar is 60px tall: logo left, theme toggle and menu button right, each 44px square.
- The drawer opens under the bar and lists the same menu as desktop in `headline-xs` weight 700 at 17px, one item per 52px row separated by a 1px `rule`.
- Parent items expand in place. Children sit on `surface`, set in 16px weight 600 and `ink-muted`. One parent is open at a time.
- The menu button, the Escape key and any route change close the drawer.
- The drawer scrolls inside itself when it is taller than the screen; the page behind does not move.
