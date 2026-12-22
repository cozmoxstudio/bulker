/**
 * Catches a render error and shows it, instead of a blank screen.
 *
 * A release build has no red box: when a screen throws during render, React unmounts
 * the whole tree and the app keeps running on a background with nothing on it. That is
 * exactly what happened on the phone the first time the steps card was tapped. Now the
 * failure names itself, with the message, the stack and the component stack, and the
 * app can be recovered without reinstalling.
 */
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

type Props = { children: React.ReactNode; onReset?: () => void };
type State = { error: Error | null; info: string; seen: number };

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, info: '', seen: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.setState({ info: info.componentStack ?? '' });
    // eslint-disable-next-line no-console
    console.error('Bulker render error:', error, info.componentStack);
  }

  render() {
    const { error, info } = this.state;
    if (!error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: '#1C1F22', paddingTop: 48, paddingHorizontal: 16 }}>
        <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
          <Text style={{ color: '#F4F5F6', fontSize: 20, fontFamily: 'IBMPlexSansArabic-SemiBold' }}>
            حصل خطأ في الشاشة
          </Text>
          <Text style={{ color: '#B8BEC4', fontSize: 14, fontFamily: 'IBMPlexSansArabic' }}>
            الشاشة اللي قبل دي وقفت. النص ده هو السبب، ابعته زي ما هو.
          </Text>
          <Text selectable style={{ color: '#E87A72', fontSize: 13, fontFamily: 'JetBrainsMono' }}>
            {error.name}: {error.message}
          </Text>
          <Text selectable style={{ color: '#929BA3', fontSize: 11, fontFamily: 'JetBrainsMono' }}>
            {(error.stack ?? '').split('\n').slice(0, 14).join('\n')}
          </Text>
          <Text selectable style={{ color: '#929BA3', fontSize: 11, fontFamily: 'JetBrainsMono' }}>
            {info.split('\n').slice(0, 10).join('\n')}
          </Text>
          <Pressable
            onPress={() => this.setState({ error: null, info: '', seen: this.state.seen + 1 })}
            style={{ marginTop: 8, paddingVertical: 12, borderRadius: 12, backgroundColor: '#E06D1F', alignItems: 'center' }}
          >
            <Text style={{ color: '#1C1F22', fontSize: 15, fontFamily: 'IBMPlexSansArabic-SemiBold' }}>جرّب تاني</Text>
          </Pressable>
          {/*
            "جرّب تاني" re-renders the same screen, so a screen that always throws leaves
            the app stuck on this card: tap, throw, tap, throw. The way out goes home.
          */}
          {this.props.onReset ? (
            <Pressable
              onPress={() => {
                this.setState({ error: null, info: '', seen: this.state.seen + 1 });
                this.props.onReset?.();
              }}
              style={{ paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(244, 245, 246, 0.18)', alignItems: 'center' }}
            >
              <Text style={{ color: '#F4F5F6', fontSize: 15, fontFamily: 'IBMPlexSansArabic-SemiBold' }}>رجوع للرئيسية</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </View>
    );
  }
}
