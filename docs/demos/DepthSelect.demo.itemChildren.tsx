import { DepthSelect } from '@gfazioli/mantine-depth-select';
import { Badge, Card, Stack, Text, Title } from '@mantine/core';
import { MantineDemo } from '@mantinex/demo';

function Demo() {
  return (
    <DepthSelect w={400} h={180}>
      <DepthSelect.Item value="mercury">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="gray">88 days</Badge>
          <Title order={4} mt="xs">
            Mercury
          </Title>
          <Text c="dimmed">The smallest planet, and the closest to the Sun.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="venus">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="orange">225 days</Badge>
          <Title order={4} mt="xs">
            Venus
          </Title>
          <Text c="dimmed">The hottest one, under a sky of thick clouds.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="earth">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="blue">365 days</Badge>
          <Title order={4} mt="xs">
            Earth
          </Title>
          <Text c="dimmed">The one you are reading this on.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="mars">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="red">687 days</Badge>
          <Title order={4} mt="xs">
            Mars
          </Title>
          <Text c="dimmed">Home of the tallest volcano we know.</Text>
        </Card>
      </DepthSelect.Item>
    </DepthSelect>
  );
}

const code = `
import { DepthSelect } from '@gfazioli/mantine-depth-select';
import { Badge, Card, Text, Title } from '@mantine/core';

function Demo() {
  return (
    <DepthSelect w={400} h={180}>
      <DepthSelect.Item value="mercury">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="gray">88 days</Badge>
          <Title order={4} mt="xs">
            Mercury
          </Title>
          <Text c="dimmed">The smallest planet, and the closest to the Sun.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="venus">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="orange">225 days</Badge>
          <Title order={4} mt="xs">
            Venus
          </Title>
          <Text c="dimmed">The hottest one, under a sky of thick clouds.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="earth">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="blue">365 days</Badge>
          <Title order={4} mt="xs">
            Earth
          </Title>
          <Text c="dimmed">The one you are reading this on.</Text>
        </Card>
      </DepthSelect.Item>
      <DepthSelect.Item value="mars">
        <Card withBorder shadow="sm" h="100%">
          <Badge color="red">687 days</Badge>
          <Title order={4} mt="xs">
            Mars
          </Title>
          <Text c="dimmed">Home of the tallest volcano we know.</Text>
        </Card>
      </DepthSelect.Item>
    </DepthSelect>
  );
}
`;

export const itemChildren: MantineDemo = {
  type: 'code',
  // Room for the cards behind, which rise above the stack
  component: () => (
    <Stack pt={60}>
      <Demo />
    </Stack>
  ),
  centered: true,
  defaultExpanded: false,
  code,
};
