import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/message_repo/message_repository.dart';
import '../../data/front_desk_models.dart';

sealed class MessagesState {
  const MessagesState();
}

class MessagesLoading extends MessagesState {
  const MessagesLoading();
}

class MessagesLoaded extends MessagesState {
  final List<ContactMessage> messages;

  const MessagesLoaded(this.messages);
}

class MessagesError extends MessagesState {
  final String message;

  const MessagesError(this.message);
}

/// Contact-form messages for the front desk. One action (load), so a Cubit.
class MessagesCubit extends Cubit<MessagesState> {
  MessagesCubit(this._repository) : super(const MessagesLoading());

  final MessageRepository _repository;

  Future<void> load() async {
    if (state is! MessagesLoaded) emit(const MessagesLoading());
    try {
      emit(MessagesLoaded(await _repository.getAll()));
    } on ApiException catch (e) {
      emit(MessagesError(e.message));
    }
  }
}
