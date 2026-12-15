import { EmailHeader, EmailFooter, styles, Logo, SignOff } from './components';
import {
  Body,
  Container,
  Head,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Tailwind,
} from '@react-email/components';
import * as React from 'react';

const WelcomeEmail = () => (
  <Html>
    <Head />
    <Preview>Welcome to abtme.nyc - The delightfully rich link-in-bio</Preview>
    <Tailwind>
      <Body style={styles.main}>
        <Container style={styles.container}>
          <Logo />
          <EmailHeader
            title="Welcome to abtme.nyc"
            subtitle="The link-in-bio for New Yorkers"
            imageUrl="https://cdn.lin.ky/email-assets/welcome-header.png"
            imageAlt="Welcome to abtme.nyc"
          />

          <Section>
            <Text style={styles.paragraph}>Thanks for signing up!</Text>

            <Text style={styles.paragraph}>
              Welcome to abtme.nyc, the link-in-bio for New Yorkers. Your page
              is your own little corner of the internet, on a New York address.
            </Text>

            <Text style={styles.paragraph}>
              To help you get the most out of abtme.nyc, here's a few
              recommended first steps:
            </Text>

            <ul style={styles.list}>
              <li style={styles.listItem}>
                <Link href="https://abtme.nyc/edit" style={styles.link}>
                  Setup your first page
                </Link>
              </li>
              <li style={styles.listItem}>
                Add some blocks: your portfolio, Instagram, Spotify, a map to
                your spot
              </li>
              <li style={styles.listItem}>
                Put your abtme.nyc link in your bio!
              </li>
            </ul>

            <Text style={styles.paragraph}>
              If you have any questions or feedback, feel free to reply to this
              email!
            </Text>

            <SignOff />
          </Section>

          <EmailFooter />
        </Container>
      </Body>
    </Tailwind>
  </Html>
);

export default WelcomeEmail;
