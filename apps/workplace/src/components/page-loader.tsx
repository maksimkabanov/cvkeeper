import { Center, Loader } from "@mantine/core";

/** In place of a page or a part of it that is still loading. */
export function PageLoader() {
  return (
    <Center py="xl">
      <Loader />
    </Center>
  );
}
