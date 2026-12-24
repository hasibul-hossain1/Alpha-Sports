// How customers reach the turf. Each stays hidden until it is set in the environment.
export const turfAddress = process.env.NEXT_PUBLIC_TURF_ADDRESS;
export const turfPhone = process.env.NEXT_PUBLIC_TURF_PHONE;
export const turfPhoneLink = `tel:${turfPhone?.replace(/\s/g, "")}`;
