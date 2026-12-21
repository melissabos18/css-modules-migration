/**
 * Type voor de layoutClassName prop.
 * Hiermee kan een parent uitsluitend layout-properties meegeven aan een component.
 *
 * Toegestaan: display, flex, flex-direction, align-items, justify-content,
 *             flex-shrink, flex-grow, flex-wrap, margin, position, top, right,
 *             bottom, left, z-index, overflow
 *
 * Niet toegestaan: padding, color, background, font-size, font-weight,
 *                  font-family, border, border-radius, opacity
 */
export type LayoutClassName = string;
