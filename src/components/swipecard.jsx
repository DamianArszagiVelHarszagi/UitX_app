import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
	Easing,
	Extrapolation,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { AvatarStack, Chip, Tag } from "@/components/ui";
import { photoUrl } from "@/lib/events";
import { colors, fonts } from "@/styles/colors";

// Swipe rechts = "going", swipe links = "save". onSwipe krijgt het antwoord als de kaart weg is.
export default function SwipeCard({ event, onSwipe }) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const offset = useSharedValue(0);
	const arrowY = useSharedValue(0);
	// Na zoveel px staat de kaart op 60 graden. Verder gaat ze niet, en pas dan telt de swipe.
	const limit = width * 0.35;

	function flyAway(direction) {
		"worklet";
		const answer = direction > 0 ? "going" : "save";
		offset.set(
			withTiming(direction * width * 1.5, { duration: 250, easing: Easing.out(Easing.quad) }, (finished) => {
				"worklet";
				if (finished) {
					scheduleOnRN(onSwipe, answer);
				}
			}),
		);
	}

	const pan = usePanGesture({
		activeOffsetX: [-12, 12],
		failOffsetY: [-12, 12],
		onUpdate: (e) => {
			"worklet";
			offset.set(Math.min(Math.max(e.translationX, -limit), limit));
		},
		onDeactivate: (e) => {
			"worklet";
			// Losgelaten op 60 graden: de keuze telt. Eerder losgelaten: de kaart veert terug.
			const position = offset.get();
			if (!e.canceled && Math.abs(position) >= limit) {
				flyAway(Math.sign(position));
			} else {
				offset.set(withSpring(0));
			}
		},
	});

	// De dubbele pijl beweegt zacht op en neer.
	useEffect(() => {
		arrowY.set(withRepeat(withSequence(withTiming(-4, { duration: 700 }), withTiming(0, { duration: 700 })), -1));
	}, [arrowY]);

	const cardStyle = useAnimatedStyle(() => {
		"worklet";
		const rotate = interpolate(offset.get(), [-limit, 0, limit], [-60, 0, 60], Extrapolation.CLAMP);
		return { transform: [{ translateX: offset.get() }, { rotate: `${rotate}deg` }] };
	});

	// De badge komt pas op de laatste px voor 60 graden.
	const goingStyle = useAnimatedStyle(() => {
		"worklet";
		const progress = interpolate(offset.get(), [limit - 8, limit], [0, 1], Extrapolation.CLAMP);
		return { opacity: progress, transform: [{ scale: 0.8 + progress * 0.2 }] };
	});

	const saveStyle = useAnimatedStyle(() => {
		"worklet";
		const progress = interpolate(offset.get(), [-limit + 8, -limit], [0, 1], Extrapolation.CLAMP);
		return { opacity: progress, transform: [{ scale: 0.8 + progress * 0.2 }] };
	});

	// De hints verdwijnen zacht zodra je begint te swipen.
	const hintStyle = useAnimatedStyle(() => {
		"worklet";
		return { opacity: interpolate(Math.abs(offset.get()), [0, limit / 2], [1, 0], Extrapolation.CLAMP) };
	});

	const arrowStyle = useAnimatedStyle(() => {
		"worklet";
		return { transform: [{ translateY: arrowY.get() }] };
	});

	const place = [event.place, event.city].filter(Boolean).join(", ");
	const friends = event.friendsGoing.slice(0, 3);

	return (
		<View style={styles.box}>
			<GestureDetector gesture={pan}>
				<Animated.View
					style={[styles.card, cardStyle]}
					accessibilityActions={[
						{ name: "going", label: "Ik ga" },
						{ name: "save", label: "Bewaren" },
					]}
					onAccessibilityAction={(e) => onSwipe(e.nativeEvent.actionName)}
				>
					{/* De hoek linksboven blijft vrij: publiq zet daar een AI-label van 32 px. */}
					<View style={styles.photoBox}>
						<Image
							source={photoUrl(event.photo, 1080, 1920)}
							style={styles.photo}
							contentFit="cover"
							transition={300}
						/>
						{/* "concert" -> "Concert" */}
						{event.category ? <Tag label={event.category[0].toUpperCase() + event.category.slice(1)} style={styles.tag} /> : null}
						{/* Hints: links swipen = bewaren, rechts swipen = ik ga. */}
						<Animated.View style={[styles.hint, styles.hintLeft, hintStyle]}>
							<Ionicons name="chevron-back" size={20} color={colors.white} />
						</Animated.View>
						<Animated.View style={[styles.hint, styles.hintRight, hintStyle]}>
							<Ionicons name="chevron-forward" size={20} color={colors.white} />
						</Animated.View>
					</View>
					<View style={styles.info}>
						<Text style={styles.title} numberOfLines={2}>{event.title}</Text>
						<View style={styles.row}>
							<View style={styles.chips}>
								{event.dateText ? <Chip label={event.dateText} style={styles.chip} /> : null}
								{event.startTime ? <Chip label={event.startTime} style={styles.chip} /> : null}
								{place ? <Chip label={place} style={styles.chip} /> : null}
							</View>
							{friends.length > 0 ? (
								<AvatarStack
									uris={friends.map((friend) => friend.avatar)}
									names={friends.map((friend) => friend.name)}
									size={56}
								/>
							) : null}
						</View>
						<Pressable
							style={styles.arrow}
							hitSlop={12}
							accessibilityLabel="Meer info"
							onPress={() => router.push({ pathname: "/detail", params: { id: event.id } })}
						>
							<Animated.View style={arrowStyle}>
								<Ionicons name="chevron-up" size={18} color={colors.white} style={styles.arrowTop} />
								<Ionicons name="chevron-up" size={18} color={colors.white} />
							</Animated.View>
						</Pressable>
						{event.organizer ? (
							<Text style={styles.organizer} numberOfLines={1}>Door {event.organizer}</Text>
						) : null}
					</View>
				</Animated.View>
			</GestureDetector>
			{/* De badge staat rechtsboven en draait niet mee, anders valt ze op 60 graden buiten het scherm. */}
			<View style={styles.badges}>
				<Animated.View style={[styles.badge, goingStyle]}>
					<Ionicons name="checkmark" size={22} color={colors.white} />
					<Text style={styles.badgeText}>Ik ga</Text>
				</Animated.View>
				<Animated.View style={[styles.badge, styles.badgeOnTop, saveStyle]}>
					<Ionicons name="heart" size={20} color={colors.white} />
					<Text style={styles.badgeText}>Bewaren</Text>
				</Animated.View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	box: {
		width: "100%",
		maxWidth: 450,
		flex: 1,
	},
	card: {
		flex: 1,
		backgroundColor: colors.purple,
		borderRadius: 12,
		overflow: "hidden",
	},
	photoBox: {
		flex: 1,
	},
	photo: {
		flex: 1,
		backgroundColor: colors.purple,
	},
	tag: {
		position: "absolute",
		left: 24,
		bottom: 22,
	},
	hint: {
		position: "absolute",
		top: "50%",
		marginTop: -18,
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: "rgba(0, 0, 0, 0.35)",
		alignItems: "center",
		justifyContent: "center",
		pointerEvents: "none",
	},
	hintLeft: {
		left: 12,
	},
	hintRight: {
		right: 12,
	},
	badges: {
		position: "absolute",
		top: 16,
		right: 16,
		alignItems: "flex-end",
		pointerEvents: "none",
	},
	badge: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		height: 46,
		paddingHorizontal: 20,
		borderRadius: 12,
		backgroundColor: colors.green,
	},
	badgeOnTop: {
		position: "absolute",
		top: 0,
		right: 0,
	},
	badgeText: {
		fontFamily: fonts.title,
		fontSize: 18,
		color: colors.white,
	},
	info: {
		paddingTop: 20,
		paddingHorizontal: 24,
		paddingBottom: 16,
		gap: 10,
	},
	title: {
		fontFamily: fonts.title,
		fontSize: 24,
		lineHeight: 40,
		color: colors.white,
		marginBottom: 12,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	chips: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 10,
	},
	chip: {
		maxWidth: "100%",
	},
	// De pijl ligt bovenop de rest van de kaart (zIndex, en elevation voor Android).
	arrow: {
		alignSelf: "center",
		padding: 4,
		zIndex: 5,
		elevation: 5,
	},
	arrowTop: {
		marginBottom: -11,
	},
	organizer: {
		fontFamily: fonts.bodyBold,
		fontSize: 14,
		color: colors.white,
	},
});
