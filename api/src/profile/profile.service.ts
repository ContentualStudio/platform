import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { BetterAuthUserEntity } from "../auth/entities";
import { UserProfileEntity } from "./entities/user-profile.entity";
import { Stage1PartialAnswersInput } from "./profile.schemas";
import type { AuthenticatedUser } from "../auth/guards/session.guard";

export interface ProfileSummary {
  onboardingCompleted: boolean;
  user: {
    id: string;
    email: string;
    image: string | null;
    name: string;
  };
  stage1: {
    name: string;
    userType: string | null;
    region: string | null;
    timezone: string | null;
    platforms: string[] | null;
    experienceLevel: string | null;
    postingFrequency: string | null;
    mainGoal: string | null;
    biggestChallenge: string | null;
  };
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(UserProfileEntity)
    private readonly profileRepository: Repository<UserProfileEntity>,
    @InjectRepository(BetterAuthUserEntity)
    private readonly userRepository: Repository<BetterAuthUserEntity>,
  ) {}

  async getProfile(user: AuthenticatedUser): Promise<ProfileSummary> {
    const profile = await this.profileRepository.findOneBy({
      userId: user.id,
    });

    return this.toSummary(user, profile);
  }

  // A step can be saved on its own (partial input) so progress survives an
  // abandoned session. Completion is derived after every save rather than
  // driven by an explicit "finish" flag from the client.
  async saveStage1Answers(
    currentUser: AuthenticatedUser,
    input: Stage1PartialAnswersInput,
  ): Promise<ProfileSummary> {
    const { name, ...profileFields } = input;
    const writes: Promise<unknown>[] = [];

    if (name !== undefined && name !== currentUser.name) {
      writes.push(this.userRepository.update({ id: currentUser.id }, { name }));
    }

    if (Object.keys(profileFields).length > 0) {
      writes.push(
        this.profileRepository.upsert(
          { userId: currentUser.id, ...profileFields },
          ["userId"],
        ),
      );
    }

    await Promise.all(writes);

    const profile = await this.profileRepository.findOneBy({
      userId: currentUser.id,
    });

    if (profile && !profile.onboardingCompletedAt && this.isComplete(profile)) {
      const onboardingCompletedAt = new Date();
      await this.profileRepository.update(
        { userId: currentUser.id },
        { onboardingCompletedAt },
      );
      profile.onboardingCompletedAt = onboardingCompletedAt;
    }

    return this.toSummary(
      { ...currentUser, name: name ?? currentUser.name },
      profile,
    );
  }

  private isComplete(profile: UserProfileEntity): boolean {
    return (
      Boolean(profile.userType) &&
      Boolean(profile.region) &&
      Boolean(profile.timezone) &&
      Boolean(profile.platforms?.length) &&
      Boolean(profile.experienceLevel) &&
      Boolean(profile.postingFrequency) &&
      Boolean(profile.mainGoal) &&
      Boolean(profile.biggestChallenge)
    );
  }

  private toSummary(
    user: Pick<AuthenticatedUser, "email" | "id" | "image" | "name">,
    profile: UserProfileEntity | null,
  ): ProfileSummary {
    return {
      onboardingCompleted: Boolean(profile?.onboardingCompletedAt),
      user: {
        id: user.id,
        email: user.email,
        image: user.image,
        name: user.name,
      },
      stage1: {
        name: user.name,
        userType: profile?.userType ?? null,
        region: profile?.region ?? null,
        timezone: profile?.timezone ?? null,
        platforms: profile?.platforms ?? null,
        experienceLevel: profile?.experienceLevel ?? null,
        postingFrequency: profile?.postingFrequency ?? null,
        mainGoal: profile?.mainGoal ?? null,
        biggestChallenge: profile?.biggestChallenge ?? null,
      },
    };
  }
}
