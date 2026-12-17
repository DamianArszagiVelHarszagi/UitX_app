import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
	clamp,
	Extrapolation,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { AvatarCircle, Chip, Tag } from "@/components/ui";
import { photoUrl } from "@/lib/events";
import { colors, fonts } from "@/styles/colors";

// geen grijs hart in assets, dus het witte gekleurd
const heartIcon = require("@/assets/icons/heart_white.svg");

export default function SwipeCard({ event, onSave, hintX, hintY }) {
	const router = useRouter();
	const { width } = useWindowDimensions();
	const offset = useSharedValue(0);
	const limit = width * 0.35;
	const saved = event.isSaved;

	const pan = usePanGesture({
		enabled: !saved,
		activeOffsetX: 12,
		failOffsetY: [-12, 12],
		onBegin: () => {
			"worklet";
			hintX.set(withSpring(0));
			hintY.set(withSpring(0));
		},
		onUpdate: (e) => {
			"worklet";
			offset.set(clamp(e.translationX, 0, limit));
		},
		onDeactivate: (e) => {
			"worklet";
			if (!e.canceled && offset.get() >= limit) {
				scheduleOnRN(onSave);
			}
			offset.set(withSpring(0));
		},
	});

	const cardStyle = useAnimatedStyle(() => {
		"worklet";
		const x = offset.get() + (saved ? 0 : hintX.get());
		const rotate = interpolate(x, [0, limit], [0, 12], Extrapolation.CLAMP);
		return { transform: [{ translateX: x }, { rotate: `${rotate}deg` }] };
	});

	const saveStyle = useAnimatedStyle(() => {
		"worklet";
		const progress = interpolate(offset.get(), [limit - 8, limit], [0, 1], Extrapolation.CLAMP);
		return { opacity: progress, transform: [{ scale: 0.8 + progress * 0.2 }] };
	});

	// badge zit buiten de kaart anders schuift die mee uit beeld, maar draait wel mee
	const badgeStyle = useAnimatedStyle(() => {
		"worklet";
		const rotate = interpolate(offset.get(), [0, limit], [0, 12], Extrapolation.CLAMP);
		return { transform: [{ rotate: `${rotate}deg` }] };
	});

	const boxStyle = useAnimatedStyle(() => {
		"worklet";
		return { transform: [{ translateY: hintY.get() }] };
	});

	const place = [event.place, event.city].filter(Boolean).join(", ");
	const friends = event.friendsGoing.slice(0, 2);
	const category = event.category
		? event.category[0].toUpperCase() + event.category.slice(1)
		: null;
	const parts = [event.title, event.dateText, place];
	if (saved) parts.push("bewaard");
	const label = parts.filter(Boolean).join(", ");

	function openDetail() {
		router.push({ pathname: "/detail", params: { id: event.id } });
	}

	return (
		<Animated.View style={[styles.box, boxStyle]}>
			<GestureDetector gesture={pan}>
				<Animated.View style={[styles.card, cardStyle]}>
					<Pressable
						style={styles.fill}
						accessibilityRole="button"
						accessibilityLabel={label}
						accessibilityHint="Opent de details"
						accessibilityActions={[{ name: "activate" }, { name: "save", label: "Bewaren" }]}
						onAccessibilityAction={(e) => {
							if (e.nativeEvent.actionName === "save") onSave();
							else openDetail();
						}}
						onPress={openDetail}
					>
						<View style={styles.photoBox}>
							<Image
								source={photoUrl(event.photo, 1080, 1920)}
								style={styles.photo}
								contentFit="cover"
								transition={300}
							/>
							{/* loopt uit in hetzelfde paars als de info eronder, zo zie je geen rand */}
							<LinearGradient
								colors={["rgba(52, 12, 127, 0)", colors.purple]}
								locations={[0.6, 1]}
								style={styles.gradient}
							/>
							{category ? <Tag label={category} style={styles.tag} /> : null}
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
									<View style={styles.avatars}>
										{friends.map((friend, index) => (
											<AvatarCircle
												key={index}
												uri={friend.avatar}
												name={friend.name}
												size={66}
												style={[styles.avatar, index > 0 && styles.avatarOverlap]}
											/>
										))}
									</View>
								) : null}
							</View>
							<Text style={styles.organizer} numberOfLines={1}>
								{event.organizer ? (
									<>
										Door <Text style={styles.organizerName}>{event.organizer}</Text>
									</>
								) : null}
							</Text>
						</View>
					</Pressable>
				</Animated.View>
			</GestureDetector>
			<Animated.View
				style={[styles.badges, badgeStyle]}
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				{saved ? (
					<View style={[styles.badge, styles.saved]}>
						<Image source={heartIcon} tintColor={colors.textOnGreen} style={styles.heart} />
						<Text style={[styles.badgeText, styles.savedText]}>Bewaard</Text>
					</View>
				) : (
					<Animated.View style={[styles.badge, saveStyle]}>
						<Image source={heartIcon} tintColor={colors.textOnGreen} style={styles.heart} />
						<Text style={styles.badgeText}>Bewaren</Text>
					</Animated.View>
				)}
			</Animated.View>
		</Animated.View>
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
		borderRadius: 15,
		overflow: "hidden",
	},
	fill: {
		flex: 1,
	},
	photoBox: {
		flex: 1,
	},
	photo: {
		flex: 1,
		backgroundColor: colors.purple,
	},
	gradient: StyleSheet.absoluteFill,
	tag: {
		position: "absolute",
		left: 16,
		bottom: 16,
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
		paddingHorizontal: 24,
		borderRadius: 15,
		backgroundColor: colors.green,
	},
	heart: {
		width: 19,
		height: 16.5,
	},
	badgeText: {
		fontFamily: fonts.title,
		fontSize: 18,
		color: colors.textOnGreen,
	},
	saved: {
		height: 38,
		paddingHorizontal: 16,
	},
	savedText: {
		fontSize: 16,
	},
	info: {
		padding: 16,
		gap: 16,
	},
	title: {
		fontFamily: fonts.title,
		fontSize: 24,
		lineHeight: 30,
		color: colors.white,
	},
	row: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 16,
	},
	chips: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 8,
	},
	chip: {
		maxWidth: "100%",
	},
	avatars: {
		flexDirection: "row",
	},
	avatar: {
		borderColor: colors.purple,
	},
	avatarOverlap: {
		marginLeft: -25,
	},
	organizer: {
		height: 24,
		fontFamily: fonts.body,
		fontSize: 16,
		lineHeight: 24,
		color: colors.white,
	},
	organizerName: {
		fontFamily: fonts.bodyBold,
	},
});
