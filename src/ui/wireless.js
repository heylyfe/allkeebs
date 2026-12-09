// Detect keyboards connected over Bluetooth or 2.4 GHz, which need wired mode for config.
export function isWireless(kb) {
  const text = (
    (kb?.connection || "") +
    " " +
    (kb?.connectionDetail || "") +
    " " +
    (kb?.name || "")
  ).toLowerCase();
  return /bluetooth|wireless|2\.4|\brf\b/.test(text);
}

export function wirelessStatus(kb) {
  if (!isWireless(kb)) return { wireless: false, message: "" };
  return {
    wireless: true,
    message:
      "This keyboard is connected over Bluetooth or 2.4 GHz. Switch it to wired (cable) mode before changing keymaps, lighting or macros.",
  };
}