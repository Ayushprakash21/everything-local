pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "everything-local-native"

include(":customer:app")
include(":merchant:app")
include(":delivery-partner:app")
include(":wholesaler:app")
include(":core:common")
include(":core:models")
include(":core:network")
include(":core:database")
include(":core:authentication")
include(":core:designsystem")

project(":customer:app").projectDir = file("android-native/customer/app")
project(":merchant:app").projectDir = file("android-native/merchant/app")
project(":delivery-partner:app").projectDir = file("android-native/delivery-partner/app")
project(":wholesaler:app").projectDir = file("android-native/wholesaler/app")
project(":core:common").projectDir = file("android-native/core/common")
project(":core:models").projectDir = file("android-native/core/models")
project(":core:network").projectDir = file("android-native/core/network")
project(":core:database").projectDir = file("android-native/core/database")
project(":core:authentication").projectDir = file("android-native/core/authentication")
project(":core:designsystem").projectDir = file("android-native/core/designsystem")
