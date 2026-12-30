package com.ayushp0021.everythinglocal

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.common.AppRole
import com.ayushp0021.everythinglocal.core.common.EnvironmentConfig
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarTheme
import com.ayushp0021.everythinglocal.core.designsystem.ImageUrlResolver
import com.ayushp0021.everythinglocal.data.CustomerLocalStore
import com.ayushp0021.everythinglocal.data.CustomerLocationHelper
import com.ayushp0021.everythinglocal.data.CustomerRepository
import com.ayushp0021.everythinglocal.navigation.CustomerApp
import com.ayushp0021.everythinglocal.ui.CustomerViewModel

class MainActivity : ComponentActivity() {

    private val environmentConfig by lazy {
        EnvironmentConfig(
            environment = AppEnvironment.fromBuildConfig(BuildConfig.ENVIRONMENT),
            apiBaseUrl = BuildConfig.API_BASE_URL,
            imageBaseUrl = BuildConfig.IMAGE_BASE_URL,
            enableHttpLogging = BuildConfig.ENABLE_HTTP_LOGS,
            allowDebugUrlOverride = BuildConfig.ALLOW_DEBUG_URL_OVERRIDE
        )
    }

    private val viewModel: CustomerViewModel by viewModels {
        object : ViewModelProvider.Factory {
            override fun <T : ViewModel> create(modelClass: Class<T>): T {
                val sessionManager = SessionManager(applicationContext)
                val repository = CustomerRepository(
                    sessionManager = sessionManager,
                    environmentConfig = environmentConfig
                )
                val localStore = CustomerLocalStore(applicationContext)
                val locationHelper = CustomerLocationHelper(applicationContext)
                @Suppress("UNCHECKED_CAST")
                return CustomerViewModel(repository, localStore, locationHelper) as T
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ImageUrlResolver.configure(environmentConfig.normalizedImageBaseUrl)
        setContent {
            EveryBazaarTheme(role = AppRole.CUSTOMER) {
                CustomerApp(viewModel = viewModel)
            }
        }
    }
}
