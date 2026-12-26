import { Center, Loader } from "@mantine/core";

/** In place of a page whose code is still loading. */
export function PageLoader() {
  return (
    <Center py="xl">
      <Loader />
    </Center>
  );
}
